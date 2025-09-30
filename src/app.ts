
import { join } from 'path'
import { createBot, createProvider, createFlow, addKeyword, utils, EVENTS } from '@builderbot/bot'
import { MemoryDB as Database } from '@builderbot/bot'
import { BaileysProvider as Provider } from '@builderbot/provider-baileys'
import 'dotenv/config'
//import { chat, splitForWhatsapp } from './scripts/openai'


const PORT = process.env.PORT ?? 3008

//import {writeToSheet, readSheet} from './scripts/sheets'

//import { dateAvailable, addReservation } from './scripts/utils'





import { welcomeFlow } from './flows/welcome.flow';
import { reservationFlow, confirmationFlow} from './flows/reservation.flow';

//import {chat} from './scripts/gemini'


/* const welcomeFlow = addKeyword<Provider,Database>(EVENTS.WELCOME)
    .addAnswer("Prueba de dateAvailable.... ",
       null,
        async (ctx, ctxFn) =>{
           const date =  "2025-09-29T12:00:00.000Z"
           const dateD = new Date(date)
           const response = await dateAvailable(dateD)
           console.log(response)
           
          if(response){
            await addReservation(dateD, "holis")
          }
        },
    )
 */


const mainFlow = addKeyword<Provider, Database>(EVENTS.WELCOME)
    .addAction(async (ctx, ctxFn) => {
        const bodyText: string = ctx.body.toLowerCase();

        //Primero, el usuario esta saludando?
        const keywords: string[] = ["hola", "buenas", "ola"];
        const containsKeyword: boolean = keywords.some(keyword => bodyText.includes(keyword));
        if (containsKeyword) {
            return await ctxFn.gotoFlow(welcomeFlow);
        } //No, no esta saludando

        //Segundo, el usuario quiere reservar una mesa?
        const keywordsRes: string[] = ["reservar", "mesa", "reserva"];
        const containsKeywordRes: boolean = keywordsRes.some(keyword => bodyText.includes(keyword));
        if (containsKeywordRes) {
            return ctxFn.gotoFlow(reservationFlow) //Si, quiere reservar
        } else {
            return ctxFn.flowDynamic("No te entiendo") //No, pregunto algo directamente
        }
    })


const main = async () => {
    const adapterFlow = createFlow([welcomeFlow, reservationFlow,mainFlow, confirmationFlow])
    
    const adapterProvider = createProvider(Provider)
    const adapterDB = new Database()

    const { handleCtx, httpServer } = await createBot({
        flow: adapterFlow,
        provider: adapterProvider,
        database: adapterDB,
    })

    adapterProvider.server.post(
        '/v1/messages',
        handleCtx(async (bot, req, res) => {
            const { number, message, urlMedia } = req.body
            await bot.sendMessage(number, message, { media: urlMedia ?? null })
            return res.end('sended')
        })
    )

    adapterProvider.server.post(
        '/v1/register',
        handleCtx(async (bot, req, res) => {
            const { number, name } = req.body
            await bot.dispatch('REGISTER_FLOW', { from: number, name })
            return res.end('trigger')
        })
    )

    adapterProvider.server.post(
        '/v1/samples',
        handleCtx(async (bot, req, res) => {
            const { number, name } = req.body
            await bot.dispatch('SAMPLES', { from: number, name })
            return res.end('trigger')
        })
    )

    adapterProvider.server.post(
        '/v1/blacklist',
        handleCtx(async (bot, req, res) => {
            const { number, intent } = req.body
            if (intent === 'remove') bot.blacklist.remove(number)
            if (intent === 'add') bot.blacklist.add(number)

            res.writeHead(200, { 'Content-Type': 'application/json' })
            return res.end(JSON.stringify({ status: 'ok', number, intent }))
        })
    )

    httpServer(+PORT)
}

main()
