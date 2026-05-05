import express from 'express';
import { createClient } from '@supabase/supabase-js';
import morgan from 'morgan';
import bodyParser from 'body-parser';
import 'dotenv/config';
import nodemon from 'nodemon';
import cors from 'cors'; 

const app = express();

// logs
app.use(morgan('combined'));
app.use(cors());
app.use(bodyParser.urlencoded({extended: true})); //le os dados do form e converte em json
app.use(bodyParser.json()); //permitir acessar dados enviados do json

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY 
);

app.get('/salgados', async (req, res) => {
  const { data, error } = await supabase
    .from('produtos') 
    .select('*');     

  if (error) {
    return res.status(500).json(error);
  }

  res.json(data);
});

// app.listen(process.env.PORT, () => {
//   console.log('Servidor rodando na porta 8080');
// });
app.listen(process.env.PORT || 8080, '0.0.0.0', () => {
  console.log(`Servidor rodando em http://172.23.21.224:8080`);
});