import mongoose from 'mongoose';

function cloneValue(val) {
  if (val instanceof Date) return new Date(val.getTime());
  if (Array.isArray(val)) return val.map(cloneValue);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = cloneValue(v);
    }
    return out;
  }
  return val;
}

function matchesCondition(docVal, cond) {
  if (cond && typeof cond === 'object' && !(cond instanceof Date) && !(cond instanceof RegExp)) {
    if ('$gt' in cond) {
      const a = docVal instanceof Date ? docVal.getTime() : docVal;
      const b = cond.$gt instanceof Date ? cond.$gt.getTime() : cond.$gt;
      if (!(a > b)) return false;
    }
    if ('$gte' in cond) {
      const a = docVal instanceof Date ? docVal.getTime() : docVal;
      const b = cond.$gte instanceof Date ? cond.$gte.getTime() : cond.$gte;
      if (!(a >= b)) return false;
    }
    if ('$lt' in cond) {
      const a = docVal instanceof Date ? docVal.getTime() : docVal;
      const b = cond.$lt instanceof Date ? cond.$lt.getTime() : cond.$lt;
      if (!(a < b)) return false;
    }
    if ('$in' in cond && Array.isArray(cond.$in)) {
      if (!cond.$in.includes(docVal)) return false;
    }
    if ('$regex' in cond) {
      const rx = cond.$regex instanceof RegExp ? cond.$regex : new RegExp(cond.$regex, cond.$options || '');
      if (!rx.test(String(docVal ?? ''))) return false;
    }
    if (!('$gt' in cond || '$gte' in cond || '$lt' in cond || '$in' in cond || '$regex' in cond)) {
      return String(docVal) === String(cond);
    }
    return true;
  }
  if (cond instanceof RegExp) return cond.test(String(docVal ?? ''));
  return docVal === cond;
}

function matchesQuery(doc, query = {}) {
  for (const [key, value] of Object.entries(query)) {
    if (key === '$or' && Array.isArray(value)) {
      if (!value.some((sub) => matchesQuery(doc, sub))) return false;
      continue;
    }
    if (key === '$and' && Array.isArray(value)) {
      if (!value.every((sub) => matchesQuery(doc, sub))) return false;
      continue;
    }
    const docVal = key === '_id' ? String(doc._id) : doc[key];
    if (!matchesCondition(docVal, value)) return false;
  }
  return true;
}

function applySelect(obj, selectSpec) {
  if (!selectSpec || typeof selectSpec !== 'string') return obj;
  const fields = selectSpec.trim().split(/\s+/).filter(Boolean);
  if (!fields.length) return obj;
  const excludes = fields.filter((f) => f.startsWith('-')).map((f) => f.slice(1));
  const includes = fields.filter((f) => !f.startsWith('-'));
  if (includes.length) {
    const out = { _id: obj._id };
    for (const f of includes) out[f] = obj[f];
    return out;
  }
  if (excludes.length) {
    const out = { ...obj };
    for (const f of excludes) delete out[f];
    return out;
  }
  return obj;
}

function createQueryBuilder(getItems, isSingle = false) {
  let sortSpec = null;
  let limitCount = null;
  let selectSpec = null;

  const execute = async () => {
    const result = await getItems();
    if (isSingle) {
      if (!result) return null;
      return selectSpec ? applySelect(result, selectSpec) : result;
    }
    let list = Array.isArray(result) ? [...result] : [];
    if (sortSpec) {
      const entries = Object.entries(sortSpec);
      list.sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = a[k] instanceof Date ? a[k].getTime() : (a[k] ?? 0);
          const bv = b[k] instanceof Date ? b[k].getTime() : (b[k] ?? 0);
          if (av < bv) return dir < 0 ? 1 : -1;
          if (av > bv) return dir < 0 ? -1 : 1;
        }
        return 0;
      });
    }
    if (typeof limitCount === 'number') {
      list = list.slice(0, limitCount);
    }
    if (selectSpec) {
      list = list.map((item) => applySelect(item, selectSpec));
    }
    return list;
  };

  const builder = {
    sort(spec) { sortSpec = spec; return builder; },
    limit(n) { limitCount = n; return builder; },
    select(spec) { selectSpec = spec; return builder; },
    then(onFulfilled, onRejected) { return execute().then(onFulfilled, onRejected); },
    catch(onRejected) { return execute().catch(onRejected); },
  };
  return builder;
}

export function createModel(name, schema) {
  const RealModel = mongoose.model(name, schema);
  const store = [];
  const defaults = {};

  if (schema?.paths) {
    for (const [path, schemaType] of Object.entries(schema.paths)) {
      if (schemaType?.options && 'default' in schemaType.options) {
        defaults[path] = schemaType.options.default;
      }
    }
  }

  const isDbConnected = () => mongoose.connection.readyState === 1;

  function makeDoc(rawData) {
    const now = new Date();
    const doc = {
      ...cloneValue(defaults),
      ...cloneValue(rawData),
      _id: rawData._id ? String(rawData._id) : new mongoose.Types.ObjectId().toString(),
      createdAt: rawData.createdAt || now,
      updatedAt: rawData.updatedAt || now,
    };
    Object.defineProperty(doc, 'toObject', {
      enumerable: false,
      value: () => cloneValue(doc),
    });
    Object.defineProperty(doc, 'markModified', {
      enumerable: false,
      value: () => {},
    });
    Object.defineProperty(doc, 'save', {
      enumerable: false,
      value: async () => {
        doc.updatedAt = new Date();
        const idx = store.findIndex((item) => String(item._id) === String(doc._id));
        if (idx >= 0) {
          store[idx] = doc;
        } else {
          store.push(doc);
        }
        return doc;
      },
    });
    Object.defineProperty(doc, 'deleteOne', {
      enumerable: false,
      value: async () => {
        const idx = store.findIndex((item) => String(item._id) === String(doc._id));
        if (idx >= 0) store.splice(idx, 1);
        return { deletedCount: idx >= 0 ? 1 : 0 };
      },
    });
    return doc;
  }

  function applyUpdate(doc, update) {
    if (!update || typeof update !== 'object') return;
    if (update.$set && typeof update.$set === 'object') {
      for (const [k, v] of Object.entries(update.$set)) doc[k] = cloneValue(v);
    }
    if (update.$inc && typeof update.$inc === 'object') {
      for (const [k, v] of Object.entries(update.$inc)) {
        doc[k] = (Number(doc[k]) || 0) + Number(v || 0);
      }
    }
    for (const [k, v] of Object.entries(update)) {
      if (k.startsWith('$')) continue;
      doc[k] = cloneValue(v);
    }
    doc.updatedAt = new Date();
  }

  function ModelProxy(data = {}) {
    if (isDbConnected()) {
      return new RealModel(data);
    }
    return makeDoc(data);
  }

  ModelProxy.find = (query = {}) => {
    if (isDbConnected()) return RealModel.find(query);
    return createQueryBuilder(async () => store.filter((doc) => matchesQuery(doc, query)), false);
  };

  ModelProxy.findOne = (query = {}) => {
    if (isDbConnected()) return RealModel.findOne(query);
    return createQueryBuilder(async () => store.find((doc) => matchesQuery(doc, query)) || null, true);
  };

  ModelProxy.findById = (id) => {
    if (isDbConnected()) return RealModel.findById(id);
    return createQueryBuilder(async () => store.find((doc) => String(doc._id) === String(id)) || null, true);
  };

  ModelProxy.exists = async (query = {}) => {
    if (isDbConnected()) return RealModel.exists(query);
    const found = store.find((doc) => matchesQuery(doc, query));
    return found ? { _id: found._id } : null;
  };

  ModelProxy.create = async (data) => {
    if (isDbConnected()) return RealModel.create(data);
    const doc = makeDoc(data);
    store.push(doc);
    return doc;
  };

  ModelProxy.findOneAndUpdate = (query = {}, update = {}, options = {}) => {
    if (isDbConnected()) return RealModel.findOneAndUpdate(query, update, options);
    return createQueryBuilder(async () => {
      let doc = store.find((item) => matchesQuery(item, query));
      if (!doc && options.upsert) {
        const seed = {};
        for (const [k, v] of Object.entries(query)) {
          if (!k.startsWith('$') && (typeof v !== 'object' || v === null)) seed[k] = v;
        }
        doc = makeDoc(seed);
        store.push(doc);
      }
      if (!doc) return null;
      applyUpdate(doc, update);
      return doc;
    }, true);
  };

  ModelProxy.findByIdAndUpdate = (id, update = {}, options = {}) => {
    if (isDbConnected()) return RealModel.findByIdAndUpdate(id, update, options);
    return ModelProxy.findOneAndUpdate({ _id: String(id) }, update, options);
  };

  ModelProxy.findOneAndDelete = async (query = {}) => {
    if (isDbConnected()) return RealModel.findOneAndDelete(query);
    const idx = store.findIndex((item) => matchesQuery(item, query));
    if (idx === -1) return null;
    const [removed] = store.splice(idx, 1);
    return removed;
  };

  ModelProxy.findByIdAndDelete = async (id) => {
    if (isDbConnected()) return RealModel.findByIdAndDelete(id);
    return ModelProxy.findOneAndDelete({ _id: String(id) });
  };

  ModelProxy.deleteOne = async (query = {}) => {
    if (isDbConnected()) return RealModel.deleteOne(query);
    const idx = store.findIndex((item) => matchesQuery(item, query));
    if (idx === -1) return { deletedCount: 0 };
    store.splice(idx, 1);
    return { deletedCount: 1 };
  };

  ModelProxy.deleteMany = async (query = {}) => {
    if (isDbConnected()) return RealModel.deleteMany(query);
    let count = 0;
    for (let i = store.length - 1; i >= 0; i--) {
      if (matchesQuery(store[i], query)) {
        store.splice(i, 1);
        count++;
      }
    }
    return { deletedCount: count };
  };

  ModelProxy.updateMany = async (query = {}, update = {}) => {
    if (isDbConnected()) return RealModel.updateMany(query, update);
    let modified = 0;
    for (const doc of store) {
      if (matchesQuery(doc, query)) {
        applyUpdate(doc, update);
        modified++;
      }
    }
    return { modifiedCount: modified };
  };

  return ModelProxy;
}
