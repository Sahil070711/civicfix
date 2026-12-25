const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function backupDatabase() {
    if (!process.env.MONGO_URI) {
        throw new Error('MONGO_URI is not configured in server/.env');
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.resolve(__dirname, '../../backups', `civicfix-${timestamp}`);
    fs.mkdirSync(backupDir, { recursive: true });

    await mongoose.connect(process.env.MONGO_URI);
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();

    const manifest = {
        createdAt: new Date().toISOString(),
        database: db.databaseName,
        collections: {},
    };

    for (const col of collections) {
        const docs = await db.collection(col.name).find({}).toArray();
        const filePath = path.join(backupDir, `${col.name}.json`);
        fs.writeFileSync(filePath, JSON.stringify(docs, null, 2), 'utf8');
        manifest.collections[col.name] = docs.length;
    }

    fs.writeFileSync(path.join(backupDir, '_manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
    await mongoose.disconnect();

    console.log('Backup completed successfully:', backupDir);
    console.log('Summary:', JSON.stringify(manifest.collections));
}

backupDatabase().catch((err) => {
    console.error('Database backup failed:', err.message);
    process.exit(1);
});
