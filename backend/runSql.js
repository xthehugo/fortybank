import fs from 'fs';
import pool from './src/config/database.js';

const sqlScript = fs.readFileSync('./database.sql', 'utf8');
const queries = sqlScript.split(';').map(q => q.trim()).filter(q => q.length > 0);

const executeSql = async () => {
  const connection = await pool.getConnection();
  try {
    for (const query of queries) {
      try {
        console.log(`Ejecutando: ${query.substring(0, 50)}...`);
        await connection.query(query);
      } catch (error) {
        console.error(`Error en query: ${error.message}`);
      }
    }
    console.log('Script SQL completado');
  } finally {
    await connection.release();
  }
};

executeSql();
