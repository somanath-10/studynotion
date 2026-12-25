const mongoose = require("mongoose");

module.exports = () => mongoose.connect(process.env.DATABASE_URL, {
    serverSelectionTimeoutMS: 10000,
}).catch(() => { throw new Error("Unable to connect to MongoDB. Check DATABASE_URL and network access."); });
