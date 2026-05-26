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

function formatarMoeda(valor) {
  return Number(valor || 0).toFixed(2)
}

async function buscarUsuarioPorCredenciais(email, senha) {
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nome, email, admin')
    .eq('email', email)
    .eq('senha', senha)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

async function buscarUsuarioPorEmail(email) {
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nome, email, admin')
    .eq('email', email)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

async function buscarUsuarioPorId(usuarioId) {
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nome, email, admin')
    .eq('id', usuarioId)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

function normalizarItensPedido(itens) {
  if (!Array.isArray(itens)) {
    return []
  }

  return itens
    .map((item) => ({
      id: item.id ?? null,
      nome: String(item.nome || '').trim(),
      precoUnitario: Number(item.precoUnitario),
      quantidade: Number(item.quantidade),
    }))
    .filter((item) => item.nome && item.precoUnitario > 0 && item.quantidade > 0)
}

function calcularValorTotalPedido(itens) {
  return itens.reduce((total, item) => {
    return total + item.precoUnitario * item.quantidade
  }, 0)
}

function montarDescricaoPedido(itens) {
  return itens
    .map((item) => {
      const subtotal = item.precoUnitario * item.quantidade
      return `${item.nome} x${item.quantidade} - R$ ${formatarMoeda(subtotal)}`
    })
    .join(' | ')
}

function validarPedido({ usuarioId, itensPedido }) {
  if (!usuarioId) {
    return 'Voce precisa estar logado para finalizar o pedido.'
  }

  if (itensPedido.length === 0) {
    return 'O pedido precisa ter pelo menos um item valido.'
  }

  return ''
}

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

async function buscarProdutoPorId(produtoId) {
  const { data, error } = await supabase
    .from('produtos')
    .select('*')
    .eq('id', produtoId)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

function normalizarProduto(payload) {
  return {
    nome: String(payload.nome || '').trim(),
    descricao: String(payload.descricao || '').trim(),
    preco: Number(payload.preco),
    imagem_url: String(payload.imagem_url || '').trim(),
    categoria_id: Number(payload.categoria_id) || 0,
  }
}

function validarProduto(produto) {
  if (!produto.nome) {
    return 'Informe o nome do produto.'
  }

  if (!produto.descricao) {
    return 'Informe a descricao do produto.'
  }

  if (!(produto.preco > 0)) {
    return 'Informe um preco valido.'
  }

  if (!produto.imagem_url) {
    return 'Informe a URL da imagem do produto.'
  }

  if (!produto.categoria_id) {
    return 'Informe a categoria do produto.'
  }

  return ''
}

async function buscarPedidosPendentesPorEmail(emailUsuario) {
  const { data, error } = await supabase
    .from('pedidos')
    .select('id, email_id, descricao_pedido, valorTotal, pedidoPago')
    .eq('pedidoPago', false)
    .eq('email_id', emailUsuario)
    .order('id', { ascending: false })

  if (error) {
    throw error
  }

  return data || []
}

async function buscarTodosPedidosPendentes() {
  const { data, error } = await supabase
    .from('pedidos')
    .select('id, email_id, descricao_pedido, valorTotal, pedidoPago')
    .eq('pedidoPago', false)
    .order('id', { ascending: false })

  if (error) {
    throw error
  }

  return data || []
}

async function buscarPedidosConcluidosPorEmail(emailUsuario) {
  const { data, error } = await supabase
    .from('pedidos')
    .select('id, email_id, descricao_pedido, valorTotal, pedidoPago')
    .eq('pedidoPago', true)
    .eq('email_id', emailUsuario)
    .order('id', { ascending: false })

  if (error) {
    throw error
  }

  return data || []
}

async function buscarTodosPedidosConcluidos() {
  const { data, error } = await supabase
    .from('pedidos')
    .select('id, email_id, descricao_pedido, valorTotal, pedidoPago')
    .eq('pedidoPago', true)
    .order('id', { ascending: false })

  if (error) {
    throw error
  }

  return data || []
}

async function buscarPedidoPorId(pedidoId) {
  const { data, error } = await supabase
    .from('pedidos')
    .select('id, email_id, descricao_pedido, valorTotal, pedidoPago')
    .eq('id', pedidoId)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

async function marcarPedidoComoPago(pedidoId) {
  const { data, error } = await supabase
    .from('pedidos')
    .update({ pedidoPago: true })
    .eq('id', pedidoId)
    .select('id, email_id, descricao_pedido, valorTotal, pedidoPago')
    .single()

  if (error) {
    throw error
  }

  return data
}

async function validarAdministrador(usuarioId) {
  const usuario = await buscarUsuarioPorId(usuarioId)

  if (!usuario) {
    return { erro: { status: 404, mensagem: 'Usuario nao encontrado.' } }
  }

  if (!usuario.admin) {
    return { erro: { status: 403, mensagem: 'Somente administradores podem gerenciar produtos.' } }
  }

  return { usuario }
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

app.post('/produtos', async (req, res) => {
  const usuarioId = Number(req.body.usuarioId) || 0

  if (!usuarioId) {
    return res.status(400).json({ error: 'Informe o usuario logado.' })
  }

  const { erro } = await validarAdministrador(usuarioId)

  if (erro) {
    return res.status(erro.status).json({ error: erro.mensagem })
  }

  const produto = normalizarProduto(req.body)
  const erroValidacao = validarProduto(produto)

  if (erroValidacao) {
    return res.status(400).json({ error: erroValidacao })
  }

  try {
    const { data, error } = await supabase
      .from('produtos')
      .insert([produto])
      .select('*')
      .single()

    if (error) {
      throw error
    }

    res.status(201).json(data)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.patch('/produtos/:id', async (req, res) => {
  const produtoId = Number(req.params.id) || 0
  const usuarioId = Number(req.body.usuarioId) || 0

  if (!produtoId || !usuarioId) {
    return res.status(400).json({ error: 'Informe o produto e o usuario.' })
  }

  const { erro } = await validarAdministrador(usuarioId)

  if (erro) {
    return res.status(erro.status).json({ error: erro.mensagem })
  }

  const produto = normalizarProduto(req.body)
  const erroValidacao = validarProduto(produto)

  if (erroValidacao) {
    return res.status(400).json({ error: erroValidacao })
  }

  try {
    const produtoExistente = await buscarProdutoPorId(produtoId)

    if (!produtoExistente) {
      return res.status(404).json({ error: 'Produto nao encontrado.' })
    }

    const { data, error } = await supabase
      .from('produtos')
      .update(produto)
      .eq('id', produtoId)
      .select('*')
      .single()

    if (error) {
      throw error
    }

    res.json(data)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.delete('/produtos/:id', async (req, res) => {
  const produtoId = Number(req.params.id) || 0
  const usuarioId = Number(req.query.usuarioId) || 0

  if (!produtoId || !usuarioId) {
    return res.status(400).json({ error: 'Informe o produto e o usuario.' })
  }

  const { erro } = await validarAdministrador(usuarioId)

  if (erro) {
    return res.status(erro.status).json({ error: erro.mensagem })
  }

  try {
    const produtoExistente = await buscarProdutoPorId(produtoId)

    if (!produtoExistente) {
      return res.status(404).json({ error: 'Produto nao encontrado.' })
    }

    const { error } = await supabase
      .from('produtos')
      .delete()
      .eq('id', produtoId)

    if (error) {
      throw error
    }

    res.json({ message: 'Produto removido com sucesso.' })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.get('/pedidos/pendentes', async (req, res) => {
  const usuarioId = Number(req.query.usuarioId) || 0

  if (!usuarioId) {
    return res.status(400).json({ error: 'Informe o usuario logado.' })
  }

  try {
    const usuario = await buscarUsuarioPorId(usuarioId)

    if (!usuario) {
      return res.status(404).json({ error: 'Usuario nao encontrado.' })
    }

    const pedidos = usuario.admin
      ? await buscarTodosPedidosPendentes()
      : await buscarPedidosPendentesPorEmail(usuario.email)

    res.json(pedidos)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.get('/pedidos/concluidos', async (req, res) => {
  const usuarioId = Number(req.query.usuarioId) || 0

  if (!usuarioId) {
    return res.status(400).json({ error: 'Informe o usuario logado.' })
  }

  try {
    const usuario = await buscarUsuarioPorId(usuarioId)

    if (!usuario) {
      return res.status(404).json({ error: 'Usuario nao encontrado.' })
    }

    const pedidos = usuario.admin
      ? await buscarTodosPedidosConcluidos()
      : await buscarPedidosConcluidosPorEmail(usuario.email)

    res.json(pedidos)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.post('/login', async (req, res) => {
  const email = String(req.body.email || '').trim()
  const senha = String(req.body.senha || '').trim()

  if (!email || !senha) {
    return res.status(400).json({ error: 'Informe e-mail e senha.' })
  }

  try {
    const usuario = await buscarUsuarioPorCredenciais(email, senha)

    if (!usuario) {
      return res.status(401).json({ error: 'E-mail ou senha invalidos.' })
    }

    res.json(usuario)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.post('/usuarios', async (req, res) => {
  const nome = String(req.body.nome || '').trim()
  const email = String(req.body.email || '').trim()
  const senha = String(req.body.senha || '').trim()

  if (!nome || !email || !senha) {
    return res.status(400).json({ error: 'Informe nome, e-mail e senha.' })
  }

  if (!email.includes('@')) {
    return res.status(400).json({ error: 'Informe um e-mail valido.' })
  }

  try {
    const usuarioExistente = await buscarUsuarioPorEmail(email)

    if (usuarioExistente) {
      return res.status(409).json({ error: 'Ja existe uma conta com esse e-mail.' })
    }

    const { data, error } = await supabase
      .from('usuarios')
      .insert([
        {
          nome,
          email,
          senha,
        },
      ])
      .select('id, nome, email, admin')
      .single()

    if (error) {
      throw error
    }

    res.status(201).json(data)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.post('/pedidos', async (req, res) => {
  const usuarioId = Number(req.body.usuarioId) || 0
  const itensPedido = normalizarItensPedido(req.body.itens)
  const pedidoPago = req.body.pedidoPago ?? false
  const valorTotal = calcularValorTotalPedido(itensPedido)
  const descricaoPedido = montarDescricaoPedido(itensPedido)
  const erroValidacao = validarPedido({ usuarioId, itensPedido })

  if (erroValidacao) {
    return res.status(400).json({ error: erroValidacao })
  }

  try {
    const usuario = await buscarUsuarioPorId(usuarioId)

    if (!usuario) {
      return res.status(404).json({ error: 'Usuario nao encontrado.' })
    }

    const { data, error } = await supabase
      .from('pedidos')
      .insert([
        {
          email_id: usuario.email,
          descricao_pedido: descricaoPedido,
          valorTotal,
          pedidoPago: Boolean(pedidoPago),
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

app.delete('/pedidos/:id', async (req, res) => {
  const pedidoId = Number(req.params.id) || 0
  const usuarioId = Number(req.query.usuarioId) || 0

  if (!pedidoId || !usuarioId) {
    return res.status(400).json({ error: 'Informe o pedido e o usuario.' })
  }

  try {
    const usuario = await buscarUsuarioPorId(usuarioId)

    if (!usuario) {
      return res.status(404).json({ error: 'Usuario nao encontrado.' })
    }

    const pedido = await buscarPedidoPorId(pedidoId)

    if (!pedido) {
      return res.status(404).json({ error: 'Pedido nao encontrado.' })
    }

    if (pedido.email_id !== usuario.email) {
      return res.status(403).json({ error: 'Voce nao pode cancelar este pedido.' })
    }

    if (pedido.pedidoPago) {
      return res.status(400).json({ error: 'Somente pedidos pendentes podem ser cancelados.' })
    }

    const { error } = await supabase
      .from('pedidos')
      .delete()
      .eq('id', pedidoId)

    if (error) {
      throw error
    }

    res.json({ message: 'Pedido cancelado com sucesso.' })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.patch('/pedidos/:id/pagar', async (req, res) => {
  const pedidoId = Number(req.params.id) || 0
  const usuarioId = Number(req.query.usuarioId) || 0

  if (!pedidoId || !usuarioId) {
    return res.status(400).json({ error: 'Informe o pedido e o usuario.' })
  }

  try {
    const usuario = await buscarUsuarioPorId(usuarioId)

    if (!usuario) {
      return res.status(404).json({ error: 'Usuario nao encontrado.' })
    }

    if (!usuario.admin) {
      return res.status(403).json({ error: 'Somente administradores podem concluir pedidos.' })
    }

    const pedido = await buscarPedidoPorId(pedidoId)

    if (!pedido) {
      return res.status(404).json({ error: 'Pedido nao encontrado.' })
    }

    if (pedido.pedidoPago) {
      return res.status(400).json({ error: 'Esse pedido ja esta concluido.' })
    }

    const pedidoAtualizado = await marcarPedidoComoPago(pedidoId)

    res.json(pedidoAtualizado)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})



const PORT = process.env.PORT || 8080;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
