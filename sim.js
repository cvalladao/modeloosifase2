/**
 * DNS OSI Deep Dive — sim.js
 *
 * Mostra a consulta DNS percorrendo TODAS as 7 camadas:
 *   Ida:   PC camada 7→1, atravessa a rede, Servidor DNS camada 1→7
 *   Volta: Servidor DNS camada 7→1, atravessa a rede, PC camada 1→7
 *
 * Cada passo ilumina exatamente a camada correta em cada coluna.
 */

/* ══════════════════════════════════════════════════
   DEFINIÇÃO DAS CAMADAS
══════════════════════════════════════════════════ */
const LAYERS = [
  { n: 7, name: 'Aplicação',    color: '#3d8ef8', pdu: 'Mensagem DNS',    action_send: 'Encapsula',  action_recv: 'Extrai' },
  { n: 6, name: 'Apresentação', color: '#6b5eff', pdu: 'Dados binários',  action_send: 'Codifica',   action_recv: 'Decodifica' },
  { n: 5, name: 'Sessão',       color: '#a040d0', pdu: 'Dados de sessão', action_send: 'Abre sessão',action_recv: 'Fecha sessão' },
  { n: 4, name: 'Transporte',   color: '#28e07a', pdu: 'Segmento UDP',    action_send: 'Adiciona UDP',action_recv: 'Remove UDP' },
  { n: 3, name: 'Rede',         color: '#f0a030', pdu: 'Pacote IP',       action_send: 'Adiciona IP', action_recv: 'Remove IP' },
  { n: 2, name: 'Enlace',       color: '#e07830', pdu: 'Quadro Ethernet', action_send: 'Emoldura',   action_recv: 'Desemoldura' },
  { n: 1, name: 'Física',       color: '#e05060', pdu: 'Bits (0s e 1s)',  action_send: 'Transmite',  action_recv: 'Recebe' },
];

/* ══════════════════════════════════════════════════
   SCRIPT DOS PASSOS
   Cada passo define:
     - side:   'client' | 'server' | 'wire'
     - layer:  1-7 (qual camada iluminar) — null para wire
     - dir:    'send' | 'recv'
     - title, desc, pdus (array de classes para pills)
══════════════════════════════════════════════════ */
const STEPS = [

  /* ─── IDA: PC → DNS ─────────────────────── */

  {
    side: 'client', layer: 7, dir: 'send',
    title: 'PC · Camada 7 — Aplicação: "Qual é o IP de google.com?"',
    desc: 'O sistema operacional precisa de um IP para "google.com". Ele cria uma Mensagem DNS do tipo QUERY com a pergunta: "tipo A, nome google.com". Este é o dado bruto que vai ser embalado camada por camada.',
    pdus: ['app'],
  },
  {
    side: 'client', layer: 6, dir: 'send',
    title: 'PC · Camada 6 — Apresentação: convertendo para bytes',
    desc: 'A mensagem DNS é serializada em formato binário padrão (RFC 1035): campos de cabeçalho, flags, ID da transação e a pergunta codificada. Resultado: uma sequência de bytes pronta para transporte.',
    pdus: ['app'],
  },
  {
    side: 'client', layer: 5, dir: 'send',
    title: 'PC · Camada 5 — Sessão: controle de transação',
    desc: 'Um ID de transação (ex: 0xA3F2) é gerado para identificar esta consulta. Quando a resposta chegar, o PC vai conferir esse ID para saber que é a resposta certa. O DNS usa sessões sem conexão (stateless via UDP).',
    pdus: ['app'],
  },
  {
    side: 'client', layer: 4, dir: 'send',
    title: 'PC · Camada 4 — Transporte: empacotando em UDP',
    desc: 'A mensagem DNS é colocada dentro de um segmento UDP. UDP é escolhido por ser rápido e leve — consultas DNS são pequenas e um retry é mais rápido que montar uma conexão TCP. Porta de origem: aleatória (ex: 52341). Porta de destino: 53 (porta padrão do DNS).',
    pdus: ['app', 'transport'],
  },
  {
    side: 'client', layer: 3, dir: 'send',
    title: 'PC · Camada 3 — Rede: adicionando endereços IP',
    desc: 'O segmento UDP é embalado num pacote IP. Cabeçalho IP incluído: IP de origem (seu PC, ex: 192.168.1.5) e IP de destino (servidor DNS, ex: 8.8.8.8 — o DNS do Google). TTL definido como 64 saltos máximos.',
    pdus: ['app', 'transport', 'network'],
  },
  {
    side: 'client', layer: 2, dir: 'send',
    title: 'PC · Camada 2 — Enlace: quadro Ethernet para o roteador',
    desc: 'O pacote IP é embalado num quadro Ethernet. Endereço MAC de origem: sua placa de rede. Endereço MAC de destino: o MAC do seu roteador (gateway local) — o ARP já resolveu isso antes. O switch vai encaminhar este quadro.',
    pdus: ['app', 'transport', 'network', 'datalink'],
  },
  {
    side: 'client', layer: 1, dir: 'send',
    title: 'PC · Camada 1 — Física: bits no fio (ou no ar)',
    desc: 'O quadro Ethernet vira bits: zeros e uns. Se você usa cabo: sinais elétricos. Se é Wi-Fi: ondas de rádio (802.11). Se é fibra: pulsos de luz. O sinal sai da sua placa de rede rumo ao roteador.',
    pdus: ['app', 'transport', 'network', 'datalink', 'physical'],
  },

  /* ─── TRAVESSIA DA REDE ─────────────────── */

  {
    side: 'wire', layer: null, dir: 'send',
    title: 'Internet: pacote viajando pelos roteadores',
    desc: 'Os bits chegam ao seu roteador. Ele remove o quadro Ethernet, lê o IP de destino (8.8.8.8) e encaminha o pacote pelo melhor caminho. Cada roteador no caminho faz o mesmo: lê o IP, decide, reencaminha. O pacote pode cruzar dezenas de roteadores em milissegundos.',
    pdus: ['transport', 'network'],
  },

  /* ─── IDA: chegando no DNS ──────────────── */

  {
    side: 'server', layer: 1, dir: 'recv',
    title: 'DNS Server · Camada 1 — Física: recebendo os bits',
    desc: 'Os bits chegam à interface de rede do servidor DNS. O hardware converte o sinal físico (elétrico, óptico ou rádio) de volta em bits digitais (0s e 1s) e os passa para a camada acima.',
    pdus: ['app', 'transport', 'network', 'datalink', 'physical'],
  },
  {
    side: 'server', layer: 2, dir: 'recv',
    title: 'DNS Server · Camada 2 — Enlace: checando o quadro Ethernet',
    desc: 'O quadro Ethernet é recebido. A camada 2 confere o MAC de destino — é para esta máquina? Sim. Remove o cabeçalho e trailer Ethernet e passa o pacote IP para a camada 3.',
    pdus: ['app', 'transport', 'network', 'datalink'],
  },
  {
    side: 'server', layer: 3, dir: 'recv',
    title: 'DNS Server · Camada 3 — Rede: verificando o IP',
    desc: 'O pacote IP é aberto. O IP de destino (8.8.8.8) bate com o IP deste servidor. O cabeçalho IP é removido e o segmento UDP é entregue para a camada 4.',
    pdus: ['app', 'transport', 'network'],
  },
  {
    side: 'server', layer: 4, dir: 'recv',
    title: 'DNS Server · Camada 4 — Transporte: abrindo o UDP',
    desc: 'O segmento UDP é aberto. A porta de destino é 53 — confirma que é uma consulta DNS. A camada 4 remove o cabeçalho UDP e entrega a mensagem DNS para a aplicação. Anota a porta de origem (52341) para saber onde responder.',
    pdus: ['app', 'transport'],
  },
  {
    side: 'server', layer: 5, dir: 'recv',
    title: 'DNS Server · Camada 5 — Sessão: conferindo o ID da transação',
    desc: 'O ID de transação (0xA3F2) é registrado. A sessão de consulta está aberta. O servidor vai usar esse ID na resposta para que o cliente saiba que a resposta é para a sua pergunta.',
    pdus: ['app'],
  },
  {
    side: 'server', layer: 6, dir: 'recv',
    title: 'DNS Server · Camada 6 — Apresentação: decodificando a mensagem',
    desc: 'Os bytes recebidos são desserializados conforme o formato DNS (RFC 1035). O servidor lê: tipo A, nome "google.com". Os dados já estão prontos para a aplicação processar.',
    pdus: ['app'],
  },
  {
    side: 'server', layer: 7, dir: 'recv',
    title: 'DNS Server · Camada 7 — Aplicação: processando a consulta',
    desc: 'O serviço DNS lê a pergunta: "Qual é o endereço IPv4 de google.com?" Consulta sua base de dados (ou repassa para outros servidores DNS hierarquicamente). Encontra a resposta: 142.250.79.46. Agora vai montar a resposta e descer as camadas novamente.',
    pdus: ['app'],
  },

  /* ─── VOLTA: DNS → PC ───────────────────── */

  {
    side: 'server', layer: 7, dir: 'send',
    title: 'DNS Server · Camada 7 — Aplicação: montando a resposta',
    desc: 'O servidor monta a Mensagem DNS de resposta: mesmo ID (0xA3F2), flag RESPONSE=1, e o registro A: "google.com → 142.250.79.46, TTL: 300s". Esta resposta vai descer as camadas do servidor para chegar até você.',
    pdus: ['app'],
  },
  {
    side: 'server', layer: 6, dir: 'send',
    title: 'DNS Server · Camada 6 — Apresentação: serializando a resposta',
    desc: 'A resposta DNS é convertida em bytes no formato padrão (RFC 1035). O registro de resposta, o IP encontrado e o TTL são codificados em binário.',
    pdus: ['app'],
  },
  {
    side: 'server', layer: 5, dir: 'send',
    title: 'DNS Server · Camada 5 — Sessão: mantendo o contexto',
    desc: 'O ID de transação original (0xA3F2) é incluído na resposta. O cliente vai usar esse ID para confirmar que esta resposta corresponde à sua pergunta (e não a de outro processo).',
    pdus: ['app'],
  },
  {
    side: 'server', layer: 4, dir: 'send',
    title: 'DNS Server · Camada 4 — Transporte: UDP de volta',
    desc: 'A resposta é embalada num segmento UDP. Desta vez: porta de origem 53 (DNS server), porta de destino 52341 (porta que o seu PC usou na pergunta). O caminho de retorno está mapeado.',
    pdus: ['app', 'transport'],
  },
  {
    side: 'server', layer: 3, dir: 'send',
    title: 'DNS Server · Camada 3 — Rede: pacote IP de volta',
    desc: 'O segmento UDP é embalado num pacote IP. Agora os IPs são invertidos: origem 8.8.8.8 (servidor DNS), destino 192.168.1.5 (seu PC). O roteamento vai levar o pacote de volta até você.',
    pdus: ['app', 'transport', 'network'],
  },
  {
    side: 'server', layer: 2, dir: 'send',
    title: 'DNS Server · Camada 2 — Enlace: quadro Ethernet saindo',
    desc: 'O pacote IP é embalado num quadro Ethernet com os endereços MAC do servidor DNS e do gateway da rede do servidor. Começa a jornada de volta pelo meio físico.',
    pdus: ['app', 'transport', 'network', 'datalink'],
  },
  {
    side: 'server', layer: 1, dir: 'send',
    title: 'DNS Server · Camada 1 — Física: bits no fio de volta',
    desc: 'O quadro é convertido em bits e transmitido pelo meio físico. A resposta já está em trânsito pela internet, seguindo o caminho de volta até o seu computador.',
    pdus: ['app', 'transport', 'network', 'datalink', 'physical'],
  },

  /* ─── TRAVESSIA DE VOLTA ────────────────── */

  {
    side: 'wire', layer: null, dir: 'recv',
    title: 'Internet: resposta viajando de volta para você',
    desc: 'Os pacotes percorrem os roteadores na direção inversa (ou um caminho diferente — a internet é dinâmica). Cada roteador lê o IP de destino (192.168.1.5) e encaminha. Em milissegundos, os bits chegam ao seu roteador local e depois ao seu PC.',
    pdus: ['transport', 'network'],
  },

  /* ─── CHEGANDO NO PC ─────────────────────── */

  {
    side: 'client', layer: 1, dir: 'recv',
    title: 'PC · Camada 1 — Física: recebendo os bits da resposta',
    desc: 'Sua placa de rede detecta o sinal no cabo ou Wi-Fi. Os bits chegam e são convertidos em dados digitais. O hardware passou os bits para a camada 2.',
    pdus: ['app', 'transport', 'network', 'datalink', 'physical'],
  },
  {
    side: 'client', layer: 2, dir: 'recv',
    title: 'PC · Camada 2 — Enlace: quadro Ethernet recebido',
    desc: 'O quadro Ethernet é recebido. O MAC de destino bate com o da sua placa de rede. A camada 2 remove o envelope Ethernet e entrega o pacote IP para a camada 3.',
    pdus: ['app', 'transport', 'network', 'datalink'],
  },
  {
    side: 'client', layer: 3, dir: 'recv',
    title: 'PC · Camada 3 — Rede: pacote IP desembalado',
    desc: 'O IP de destino (192.168.1.5) é o seu PC. O cabeçalho IP é removido e o segmento UDP é entregue para a camada 4.',
    pdus: ['app', 'transport', 'network'],
  },
  {
    side: 'client', layer: 4, dir: 'recv',
    title: 'PC · Camada 4 — Transporte: UDP aberto',
    desc: 'O segmento UDP é aberto. A porta de destino (52341) identifica o processo que fez a consulta. A mensagem DNS é extraída e entregue para a aplicação. Sem erros de checksum.',
    pdus: ['app', 'transport'],
  },
  {
    side: 'client', layer: 5, dir: 'recv',
    title: 'PC · Camada 5 — Sessão: conferindo o ID da transação',
    desc: 'O ID de transação (0xA3F2) é conferido. Bate com a consulta que o PC fez. A sessão é fechada — este diálogo está completo.',
    pdus: ['app'],
  },
  {
    side: 'client', layer: 6, dir: 'recv',
    title: 'PC · Camada 6 — Apresentação: decodificando a resposta',
    desc: 'Os bytes da resposta DNS são desserializados. O sistema operacional extrai o registro A: "google.com = 142.250.79.46, válido por 300 segundos (TTL)".',
    pdus: ['app'],
  },
  {
    side: 'client', layer: 7, dir: 'recv',
    title: 'PC · Camada 7 — Aplicação: IP recebido! ✓',
    desc: 'O sistema operacional armazena no cache DNS local: "google.com = 142.250.79.46". O browser (ou app) recebe o IP e pode agora abrir uma conexão TCP com o servidor do Google. A consulta DNS está completa — tudo isso em menos de 50ms!',
    pdus: ['app'],
  },
];

/* ══════════════════════════════════════════════════
   ESTADO
══════════════════════════════════════════════════ */
let current = -1;
const TOTAL = STEPS.length;

/* ══════════════════════════════════════════════════
   DOM
══════════════════════════════════════════════════ */
const stackClient = document.getElementById('stackClient');
const stackServer = document.getElementById('stackServer');
const infoNum     = document.getElementById('infoNum');
const infoTitle   = document.getElementById('infoTitle');
const infoDesc    = document.getElementById('infoDesc');
const infoPDU     = document.getElementById('infoPDU');
const progressBar = document.getElementById('progressBar');
const stepCount   = document.getElementById('stepCount');
const packetDot   = document.getElementById('packetDot');
const pcBox       = document.getElementById('pcBox');
const dnsBox      = document.getElementById('dnsBox');
const wireArea    = document.getElementById('wireArea');
const routers     = document.querySelectorAll('.router-node');

/* ══════════════════════════════════════════════════
   CONSTRUÇÃO DAS STACKS DE CAMADAS
══════════════════════════════════════════════════ */
function buildStack(container, side) {
  container.innerHTML = '';
  // Client: 7 down to 1 (visually top=7, bottom=1)
  // Server: same order visually
  [...LAYERS].forEach(l => {
    const card = document.createElement('div');
    card.className = 'layer-card';
    card.style.setProperty('--color', l.color);
    card.dataset.layer = l.n;
    card.dataset.side  = side;

    const actionKey = side === 'client' ? 'action_send' : 'action_recv';

    card.innerHTML = `
      <div class="env-ring"></div>
      <span class="lc-num">${l.n}</span>
      <div class="lc-body">
        <span class="lc-name">${l.name}</span>
        <span class="lc-pdu">${l.pdu}</span>
      </div>
      <span class="lc-action">${l[actionKey]}<br>dados</span>`;
    container.appendChild(card);
  });
}

buildStack(stackClient, 'client');
buildStack(stackServer, 'server');

/* ══════════════════════════════════════════════════
   UTILITÁRIOS
══════════════════════════════════════════════════ */
function getCard(side, layerN) {
  return document.querySelector(`.layer-card[data-side="${side}"][data-layer="${layerN}"]`);
}

function clearAllActive() {
  document.querySelectorAll('.layer-card').forEach(c => {
    c.classList.remove('active', 'done');
  });
}

function applyLayerState(step) {
  clearAllActive();

  if (step.side === 'wire') {
    // No layer highlight, just routers
    return;
  }

  const l = LAYERS.find(x => x.n === step.layer);
  if (!l) return;

  // Active: the current layer on the current side
  const activeCard = getCard(step.side, step.layer);
  if (activeCard) {
    activeCard.classList.add('active');
    // Update action text based on direction
    const actionSpan = activeCard.querySelector('.lc-action');
    if (actionSpan) {
      const actionKey = step.dir === 'send' ? 'action_send' : 'action_recv';
      actionSpan.innerHTML = `${l[actionKey]}<br>dados`;
    }
    activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    // Pulse
    activeCard.classList.add('passing');
    setTimeout(() => activeCard.classList.remove('passing'), 700);
  }

  // Done: layers already passed (same side, direction-aware)
  // On send: layers above (higher number) are "done"
  // On recv: layers below (lower number) are "done"
  LAYERS.forEach(ll => {
    if (ll.n === step.layer) return;
    const card = getCard(step.side, ll.n);
    if (!card) return;
    const isDone = step.dir === 'send'
      ? ll.n > step.layer   // sent already (7 first, going down)
      : ll.n < step.layer;  // received already (1 first, going up)
    if (isDone) card.classList.add('done');
  });

  // Machine box glow
  pcBox.classList.toggle('active',  step.side === 'client');
  dnsBox.classList.toggle('active', step.side === 'server');
}

/* PDU pills */
function renderPDUs(pdus) {
  infoPDU.innerHTML = '';
  if (!pdus || pdus.length === 0) return;

  const labels = {
    app: 'Mensagem DNS',
    transport: '+ Cabeçalho UDP',
    network: '+ Cabeçalho IP',
    datalink: '+ Quadro Ethernet',
    physical: '→ Bits',
  };

  // Outermost first (biggest envelope)
  const order = ['physical','datalink','network','transport','app'];
  const active = new Set(pdus);

  // Show only active, from outermost in
  order.filter(k => active.has(k)).forEach(k => {
    const pill = document.createElement('span');
    pill.className = `pdu-pill ${k}`;
    pill.textContent = labels[k];
    infoPDU.appendChild(pill);
  });
}

/* Packet animation across wire */
function animatePacket(dir, cb) {
  packetDot.style.display = 'block';
  packetDot.className = 'packet-dot ' + (dir === 'send' ? 'going' : 'returning');

  const rect = wireArea.getBoundingClientRect();
  const startX = dir === 'send' ? 0   : rect.width;
  const endX   = dir === 'send' ? rect.width : 0;
  const midY   = rect.height / 2 - 20;

  packetDot.style.left = startX + 'px';
  packetDot.style.top  = midY + 'px';
  packetDot.style.transition = 'none';

  // Light up routers sequentially
  routers.forEach((r, i) => {
    const delay = dir === 'send' ? i : (routers.length - 1 - i);
    setTimeout(() => {
      routers.forEach(x => x.classList.remove('lit'));
      r.classList.add('lit');
    }, delay * 280);
  });

  setTimeout(() => {
    packetDot.style.transition = 'left 1.2s ease-in-out, top .4s ease';
    packetDot.style.left = endX + 'px';
  }, 50);

  setTimeout(() => {
    routers.forEach(x => x.classList.remove('lit'));
    packetDot.style.display = 'none';
    if (cb) cb();
  }, 1400);
}

/* ══════════════════════════════════════════════════
   RENDER STEP
══════════════════════════════════════════════════ */
function renderStep(index) {
  const step = STEPS[index];

  // Header
  const phase = index < 8  ? 'IDA →'
               : index < 16 ? '← IDA (chegando)'
               : index < 23 ? 'VOLTA ←'
               : '← VOLTA (chegando)';

  infoNum.textContent = `Passo ${index + 1} de ${TOTAL}  ·  ${phase}`;
  infoTitle.textContent = step.title;
  infoDesc.textContent  = step.desc;
  renderPDUs(step.pdus);

  // Progress
  progressBar.style.width = ((index + 1) / TOTAL * 100) + '%';
  stepCount.textContent = `${index + 1} / ${TOTAL}`;

  // Layer highlight
  applyLayerState(step);

  // Wire animation if this is the crossing step
  if (step.side === 'wire') {
    setTimeout(() => animatePacket(step.dir, null), 200);
  }

  // Title color: send = amber, recv = green, wire = cyan
  infoTitle.style.color = step.side === 'wire'
    ? '#00e5cc'
    : step.dir === 'send' ? '#f0a030' : '#28e07a';
}

/* ══════════════════════════════════════════════════
   DONE
══════════════════════════════════════════════════ */
function showDone() {
  const overlay = document.createElement('div');
  overlay.className = 'done-overlay';
  overlay.innerHTML = `
    <div class="done-card">
      <div class="done-icon">✅</div>
      <div class="done-title">Consulta DNS concluída!</div>
      <div class="done-ip">google.com → 142.250.79.46</div>
      <div class="done-desc">
        A mensagem DNS desceu as 7 camadas do seu PC, cruzou a internet,
        subiu as 7 camadas do servidor DNS, voltou o mesmo caminho —
        <strong>30 passos</strong> em menos de <strong>50 milissegundos</strong>.<br><br>
        Agora o browser já tem o IP e pode abrir a conexão TCP com o servidor.
      </div>
      <button class="done-btn" id="doneBtn">↺ Simular novamente</button>
    </div>`;
  document.body.appendChild(overlay);

  document.getElementById('doneBtn').addEventListener('click', () => {
    overlay.remove();
    resetSim();
  });
}

/* ══════════════════════════════════════════════════
   RESET
══════════════════════════════════════════════════ */
function resetSim() {
  current = -1;
  clearAllActive();
  pcBox.classList.remove('active');
  dnsBox.classList.remove('active');
  packetDot.style.display = 'none';
  routers.forEach(r => r.classList.remove('lit'));
  progressBar.style.width = '0%';
  stepCount.textContent = `0 / ${TOTAL}`;
  infoNum.textContent   = '—';
  infoTitle.textContent = 'Pressione Enter para começar';
  infoTitle.style.color = '';
  infoDesc.textContent  = 'A consulta DNS vai descer as 7 camadas do seu PC, cruzar a rede e subir as 7 camadas do servidor DNS — depois fazer o caminho inverso com a resposta.';
  infoPDU.innerHTML     = '';
}

/* ══════════════════════════════════════════════════
   NAVEGAÇÃO
══════════════════════════════════════════════════ */
function advance() {
  if (current < TOTAL - 1) {
    current++;
    renderStep(current);
  } else {
    showDone();
  }
}

document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    advance();
  }
});

// Click anywhere on info panel also advances
document.getElementById('infoPanel').addEventListener('click', advance);

/* Init */
resetSim();
