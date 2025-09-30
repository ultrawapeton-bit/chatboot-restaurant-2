/* import { google, sheets_v4 } from 'googleapis';
import dotenv from 'dotenv';

dotenv.config(); */

import dotenv from 'dotenv';
import { google, sheets_v4 } from 'googleapis';
import { GaxiosResponse } from 'gaxios';
import fs from 'fs';
import path from 'path';
dotenv.config();

// (Opcional) si quieres evitar por completo el tema http2 vs http1:
// import { google as g } from 'googleapis';
// g.options({ http2: false });

const googleCredentials = JSON.parse(process.env.GOOGLE_JSON);

if (!googleCredentials) {
    throw new Error('GOOGLE_JSON environment variable is not defined');
}

// Ruta al archivo google.json
const googleJsonPath = path.join(process.cwd(), 'google.json');

// Verifica si el archivo google.json existe, si no, lo crea
if (!fs.existsSync(googleJsonPath)) {
    try {
        fs.writeFileSync(googleJsonPath, JSON.stringify(googleCredentials, null, 2));
        console.log('google.json file created successfully.');
    } catch (error) {
        throw new Error(`Failed to write google.json file: ${error.message}`);
    }
} else {
    console.log('google.json file already exists.');
}




const auth = new google.auth.GoogleAuth({
  //keyFile: 'google.json',
  keyFile: 'google.json',
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});


const spreadsheetId = process.env.SPREADSHEETID



// Función asíncrona para escribir datos en una hoja de cálculo de Google.
async function writeToSheet(values: any[][], range: string): Promise<GaxiosResponse<sheets_v4.Schema$UpdateValuesResponse> | void> {
    const sheets = google.sheets({ version: 'v4', auth }); // Crea una instancia cliente de la API de Sheets.
    const valueInputOption = 'USER_ENTERED'; // Cómo se deben interpretar los datos de entrada.

    const resource = {
        values
    }; // Los datos que se escribirán.

    try {
        const res = await sheets.spreadsheets.values.update({
            spreadsheetId,
            range,
            valueInputOption,
            requestBody: resource
        });
        //return res; // Devuelve la respuesta de la API de Sheets.
    } catch (error) {
        console.error('Error', error); // Registra errores.
    }
}


// Función asíncrona para leer datos de una hoja de cálculo de Google.
async function readSheet(): Promise<any[][] | void> {
    const sheets = google.sheets({ version: 'v4', auth });
    const range = "'Hoja 1'!A1:J35"

    try {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId,
            range
        });
        const rows = response.data.values; // Extrae las filas de la respuesta.
        return rows; // Devuelve las filas.
    } catch (error) {
        console.error('Error', error); // Registra errores.
    }
}

export { writeToSheet, readSheet };
