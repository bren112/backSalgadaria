import express from 'express';
import { createClient } from '@supabase/supabase-js';
import morgan from 'morgan';
import bodyParser from 'body-parser';
import 'dotenv/config';
// import nodemon from 'nodemon'; 
import cors from 'cors'; 

const app = express();

app.use(morgan('combined'));
app.use(cors());
app.use(bodyParser.urlencoded({extended: true})); 
app.use(bodyParser.json()); 

// Rota inicial
app.get('/', (req, res) => {
  res.json({ status: "API Online", message: "Bem-vindo à Salgadaria!" });
});

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY 
);

app.get('/salgados', async (req, res) => {
  const { data, error } = await supabase
    .from('produtos') 
    .select('*');     

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});

const PORT = process.env.PORT || 8080;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});