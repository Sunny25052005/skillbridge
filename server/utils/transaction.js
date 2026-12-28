const mongoose = require('mongoose');

const createHttpError = (status, message) => {
  const err = new Error(message);
  err.statusCode = status;
  return err;
};

/**
 * Executes a callback inside a MongoDB transaction when supported (replica set),
 * falling back cleanly without a transaction on standalone instances.
 */
const runWithOptionalTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const isStandaloneError =
      typeof err.message === 'string' &&
      err.message.includes('Transaction numbers are only allowed on a replica set');
    if (isStandaloneError) {
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

module.exports = { createHttpError, runWithOptionalTransaction };
