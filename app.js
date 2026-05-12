import express from 'express';
import { createClient } from '@supabase/supabase-js';
import morgan from 'morgan';
import bodyParser from 'body-parser';
import 'dotenv/config';
import cors from 'cors'; 

const app = express();

app.use(morgan('combined'));
app.use(cors());
app.use(bodyParser.urlencoded({extended: true})); 
app.use(bodyParser.json()); 

// Rota inicial
app.get('/', (req, res) => {
  res.json({ status: "API Online", message: "Bem-vindo!" });
});

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY 
);

async function buscarCategorias() {
  const { data, error } = await supabase
    .from('categoria')
    .select('id, nome')
    .order('id')

  if (error) {
    throw error
  }

  return data
}

async function buscarProdutosComCategorias() {
  const { data: produtos, error } = await supabase
    .from('produtos')
    .select('*')
    .order('id')

  if (error) {
    throw error
  }

  const categorias = await buscarCategorias()
  const categoriasPorId = new Map(
    categorias.map((categoria) => [categoria.id, categoria])
  )

  return produtos.map((produto) => ({
    ...produto,
    categoria: categoriasPorId.get(produto.categoria_id) || null,
  }))
}

app.get('/categorias', async (req, res) => {
  try {
    const categorias = await buscarCategorias()
    res.json(categorias)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.get('/salgados', async (req, res) => {
  try {
    const produtos = await buscarProdutosComCategorias()
    res.json(produtos)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.post('/pedidos', async (req, res) => {
  const { email_id, descricao_pedido, valorTotal, pedidoPago } = req.body

  try {
    const { data, error } = await supabase
      .from('pedidos')
      .insert([
        {
          email_id: email_id || null,
          descricao_pedido: descricao_pedido || null,
          valorTotal: valorTotal || 0,
          pedidoPago: pedidoPago ?? false,
        },
      ])
      .select()
      .single()

    if (error) {
      throw error
    }

    res.status(201).json(data)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})



const PORT = process.env.PORT || 8080;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
