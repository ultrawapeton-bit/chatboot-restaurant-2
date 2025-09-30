import dotenv from  'dotenv';
import {GoogleGenerativeAI} from "@google/generative-ai";

dotenv.config();

//acces your api keys as an enviroment  variable
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function chat(prompt: string, text: string){
    const model = genAI.getGenerativeModel({model: "gemini-1.5-flash"});
    const formatPrompt = 'Sos un asistente virtual. al final te voy a dar un input que envio el usuario \n \n ' + prompt + '\n\n el input del usuario es el siguiente: ' + text;

    const result = await model.generateContent(formatPrompt);
    const response = result.response;
    const answ = response.text();
    return answ


}

