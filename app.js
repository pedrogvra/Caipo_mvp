/* =========================================================
   CAIPO – MVP com fluxo: Questionário → Cronograma → Pomodoro
   ========================================================= */

/* ---- PERGUNTAS ---- */
const PERGUNTAS = [
  { texto:"Qual é o seu nome?", tipo:"texto" },
  { texto:"Qual é a sua idade?", tipo:"radio", opcoes:["12-14 anos","15-17 anos","18+"] },
  { texto:"Em que série você está?", tipo:"radio", opcoes:["Ensino Fundamental","1º ano","2º ano","3º ano","Pré-vestibular"] },
  { texto:"Você já tentou criar uma rotina de estudos antes?", tipo:"radio", opcoes:["Sim","Não"] },
  { texto:"Você consegue seguir sua rotina até o final?", tipo:"radio", opcoes:["Sim","Às vezes","Não"] },
  { texto:"O que mais atrapalha você a manter uma rotina?", tipo:"checkbox", opcoes:["Falta de foco","Procrastinação","Cansaço","Falta de organização","Celular/redes sociais"] },
  { texto:"Você costuma pensar sobre a forma como estuda?", tipo:"radio", opcoes:["Sempre","Às vezes","Raramente","Nunca"] },
  { texto:"Você sabe como aprende melhor?", tipo:"radio", opcoes:["Sim","Mais ou menos","Não"] },
  { texto:"Como você estuda atualmente?", tipo:"checkbox", opcoes:["Assistindo aulas","Fazendo exercícios","Fazendo resumos","Lendo","Misturando vários métodos"] },
  { texto:"Qual desses métodos ajuda MAIS você a aprender?", tipo:"checkbox", opcoes:["Exercícios","Videoaulas","Explicar para alguém","Resumos/mapas mentais","Revisão"] },
  { texto:"Quando você não entende um conteúdo, o que costuma fazer?", tipo:"checkbox", opcoes:["Procuro outra explicação","Releio o conteúdo","Faço exercícios","Peço ajuda","Deixo para depois"] },
  { texto:"Você consegue perceber quando realmente aprendeu um conteúdo?", tipo:"radio", opcoes:["Sim","Mais ou menos","Não"] },
  { texto:"Você costuma revisar conteúdos antigos?", tipo:"radio", opcoes:["Sempre","Às vezes","Quase nunca","Nunca"] },
  { texto:"Você acredita que apenas assistir aula é suficiente para aprender?", tipo:"radio", opcoes:["Sim","Às vezes","Não"] },
  { texto:"O que você acha que NÃO está funcionando nos seus estudos?", tipo:"checkbox", opcoes:["Não consigo manter foco","Não consigo memorizar","Não entendo o conteúdo","Não consigo me organizar","Não consigo revisar"] },
  { texto:"Qual é sua maior dificuldade atualmente?", tipo:"radio", opcoes:["Matemática","Linguagens","Ciências Humanas","Ciências da Natureza"] },
  { texto:"Você prefere estudar:", tipo:"radio", opcoes:["Sozinho","Em grupo","Tanto faz"] },
  { texto:"Você consegue estudar sem distrações?", tipo:"radio", opcoes:["Sim","Às vezes","Não"] },
  { texto:"Você gostaria que o sistema ajudasse você a descobrir formas melhores de estudar?", tipo:"radio", opcoes:["Sim","Talvez","Não"] },
];

const MSGS_CAIPO = [
  "Legal! Continue assim.","Anotado 📝","Isso me ajuda a te entender melhor.",
  "Você está indo bem!","Interessante...","Mais uma pergunta e vamos lá!"
];

const ETAPAS = [
  { id:"tela-questionario", label:"Questionário" },
  { id:"tela-cronograma",   label:"Cronograma" },
  { id:"tela-pomodoro",     label:"Pomodoro" }
];

/* ---- ESTADO ---- */
let perguntaAtual = 0;
let respostaTemporaria = "";
let telaAtual = "tela-login";

/* ---- Pomodoro state ---- */
const pomo = {
  mode: "focus",           // focus | break | longBreak
  remaining: 25*60,
  total: 25*60,
  running: false,
  intervalId: null,
  cycle: 1,                // 1..4
  completedToday: 0,
  totalFocusMin: 0,
  config: { focus:25, break:5, long:15 }
};

/* ---- STORAGE ---- */
function getUsuarios(){
  try{ return JSON.parse(localStorage.getItem("caipo_usuarios")) || []; }
  catch(e){ return []; }
}
function saveUsuarios(arr){ localStorage.setItem("caipo_usuarios", JSON.stringify(arr)); }
function getUsuarioLogadoEmail(){ return localStorage.getItem("usuarioLogado"); }
function getUsuarioLogado(){
  const email = getUsuarioLogadoEmail();
  if(!email) return null;
  return getUsuarios().find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
}
function updateUsuarioLogado(updater){
  const email = getUsuarioLogadoEmail();
  if(!email) return;
  const users = getUsuarios();
  const idx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
  if(idx === -1) return;
  updater(users[idx]);
  saveUsuarios(users);
}
function ensureDadosShape(u){
  u.dados = u.dados || {};
  u.dados.questionario = u.dados.questionario || [];
  u.dados.materias = u.dados.materias || [];
  u.dados.compromissos = u.dados.compromissos || [];
  u.dados.tempoDiario = u.dados.tempoDiario || 120;
  u.dados.questionarioConcluido = !!u.dados.questionarioConcluido;
  u.dados.pomodoros = u.dados.pomodoros || 0;
  u.dados.tempoFocoTotal = u.dados.tempoFocoTotal || 0;
  u.dados.pomoConfig = u.dados.pomoConfig || { focus:25, break:5, long:15 };
}

/* ---- NAVEGAÇÃO ---- */
function mostrarTela(id){
  telaAtual = id;
  document.querySelectorAll("#app > section").forEach(s => {
    if(s.id === id){
      s.classList.remove("hidden");
      if(["tela-questionario","tela-cronograma","tela-pomodoro"].includes(id)){
        s.style.display = "flex";
      }
    } else {
      s.classList.add("hidden");
      if(["tela-questionario","tela-cronograma","tela-pomodoro"].includes(s.id)){
        s.style.display = "none";
      }
    }
  });
  renderStepper();
  renderNavSidebar();
  atualizarStats();
  window.scrollTo({top:0, behavior:"smooth"});
}

function renderStepper(){
  const user = getUsuarioLogado();
  if(!user) return;
  ensureDadosShape(user);
  const steps = ETAPAS;
  const currentIdx = steps.findIndex(s => s.id === telaAtual);
  if(currentIdx === -1) return;

  ["stepper-1","stepper-2","stepper-3"].forEach(sid=>{
    const cont = document.getElementById(sid);
    if(!cont) return;
    cont.innerHTML = "";
    steps.forEach((step, i) => {
      const div = document.createElement("div");
      div.className = "step";
      if(i === currentIdx) div.classList.add("active");
      else if(i < currentIdx) div.classList.add("done");
      div.innerHTML = `<span class="dot">${i<currentIdx?'<i class="fas fa-check"></i>':(i+1)}</span><span>${step.label}</span>`;
      div.addEventListener("click", ()=>{
        if(step.id === "tela-pomodoro" && !user.dados.materias.length){
          toast("Adicione matérias antes de ir para o Pomodoro.","warning");
          return;
        }
        mostrarTela(step.id);
        if(step.id === "tela-questionario") carregarQuestionario();
        if(step.id === "tela-cronograma") carregarCronograma();
        if(step.id === "tela-pomodoro") carregarPomodoro();
      });
      cont.appendChild(div);
      if(i < steps.length-1){
        const line = document.createElement("div");
        line.className = "step-line" + (i < currentIdx ? " done" : "");
        cont.appendChild(line);
      }
    });
  });
}

function renderNavSidebar(){
  document.querySelectorAll(".nav-item[data-nav]").forEach(item=>{
    item.classList.toggle("active", item.dataset.nav === telaAtual);
  });
}

/* ---- TOAST ---- */
function toast(msg, tipo="success"){
  const c = document.getElementById("toast-container");
  const t = document.createElement("div");
  t.className = "toast " + (tipo==="error"?"error":tipo==="warning"?"warning":"");
  const icon = tipo==="error"?"fa-circle-xmark":tipo==="warning"?"fa-triangle-exclamation":"fa-circle-check";
  t.innerHTML = `<i class="fas ${icon}"></i> <span>${msg}</span>`;
  t.addEventListener("click", () => t.remove());
  c.appendChild(t);
  setTimeout(()=>t.remove(), 2400);
}

/* ---- LOADER ---- */
function showLoader(){
  if(document.getElementById("loader")) return;
  const div = document.createElement("div");
  div.id = "loader";
  div.className = "loader-overlay";
  div.innerHTML = '<div class="spinner"></div>';
  document.body.appendChild(div);
}
function hideLoader(){
  const l = document.getElementById("loader"); if(l) l.remove();
}

/* =========================================================
   AUTENTICAÇÃO
   ========================================================= */
function limparErros(prefix){
  document.querySelectorAll(`[id^="err-${prefix}-"]`).forEach(e=>e.textContent="");
}
function setErro(id, msg){
  const el = document.getElementById(id); if(el) el.textContent = msg;
}

document.getElementById("form-login").addEventListener("submit", e=>{
  e.preventDefault();
  limparErros("login");
  const email = document.getElementById("login-email").value.trim();
  const senha = document.getElementById("login-senha").value;
  let ok = true;
  if(!email){ setErro("err-login-email","Informe o e-mail"); ok=false; }
  if(!senha){ setErro("err-login-senha","Informe a senha"); ok=false; }
  if(!ok) return;
  const user = getUsuarios().find(u=>u.email.toLowerCase()===email.toLowerCase());
  if(!user){ setErro("err-login-email","E-mail não cadastrado"); return; }
  if(user.senha !== senha){ setErro("err-login-senha","Senha incorreta"); return; }

  showLoader();
  setTimeout(()=>{
    localStorage.setItem("usuarioLogado", user.email);
    hideLoader();
    toast(`Bem-vindo(a), ${user.nome}!`);
    entrarApp();
  }, 500);
});

document.getElementById("form-cadastro").addEventListener("submit", e=>{
  e.preventDefault();
  limparErros("cad");
  const nome = document.getElementById("cad-nome").value.trim();
  const email = document.getElementById("cad-email").value.trim();
  const senha = document.getElementById("cad-senha").value;
  const senha2 = document.getElementById("cad-senha2").value;
  let ok = true;
  if(!nome){ setErro("err-cad-nome","Informe seu nome"); ok=false; }
  if(!email){ setErro("err-cad-email","Informe o e-mail"); ok=false; }
  else if(!/^\S+@\S+\.\S+$/.test(email)){ setErro("err-cad-email","E-mail inválido"); ok=false; }
  if(!senha || senha.length<4){ setErro("err-cad-senha","Senha deve ter pelo menos 4 caracteres"); ok=false; }
  if(senha !== senha2){ setErro("err-cad-senha2","Senhas não coincidem"); ok=false; }
  if(!ok) return;

  const users = getUsuarios();
  if(users.some(u=>u.email.toLowerCase()===email.toLowerCase())){
    setErro("err-cad-email","E-mail já cadastrado"); return;
  }
  const novo = { email, senha, nome, dados:{} };
  ensureDadosShape(novo);
  users.push(novo);
  saveUsuarios(users);
  toast("Conta criada com sucesso!");
  document.getElementById("form-cadastro").reset();
  mostrarTela("tela-login");
});

document.getElementById("form-recuperar").addEventListener("submit", e=>{
  e.preventDefault();
  limparErros("rec");
  const email = document.getElementById("rec-email").value.trim();
  if(!email){ setErro("err-rec-email","Informe o e-mail"); return; }
  toast("Um link de redefinição foi enviado para o e-mail informado (simulação).","warning");
  document.getElementById("form-recuperar").reset();
  setTimeout(()=>mostrarTela("tela-login"), 800);
});

document.querySelectorAll("[data-goto]").forEach(a=>{
  a.addEventListener("click", ()=>{
    limparErros("login"); limparErros("cad"); limparErros("rec");
    mostrarTela(a.dataset.goto);
  });
});

/* =========================================================
   ENTRADA NO APP – decide qual tela mostrar
   ========================================================= */
function entrarApp(){
  const user = getUsuarioLogado();
  if(!user){ mostrarTela("tela-login"); return; }
  ensureDadosShape(user);
  document.querySelectorAll(".user-nome").forEach(el=>el.textContent = user.nome);

  if(!user.dados.questionarioConcluido){
    carregarQuestionario();
    mostrarTela("tela-questionario");
  } else {
    carregarCronograma();
    mostrarTela("tela-cronograma");
  }
}

/* =========================================================
   QUESTIONÁRIO
   ========================================================= */
function carregarQuestionario(){
  const user = getUsuarioLogado(); if(!user) return;
  ensureDadosShape(user);
  perguntaAtual = 0;
  restaurarAreaPerguntas();
  renderizarHistoricoChat();
  renderizarPergunta();
}

function renderizarHistoricoChat(){
  const cont = document.getElementById("chat-messages");
  cont.innerHTML = "";
  const user = getUsuarioLogado();
  addMsg("caipo","Oi! Eu sou o Caipo 🐧. Vou te fazer algumas perguntas para entender melhor como você estuda.");
  if(user.dados.questionario && user.dados.questionario.length){
    user.dados.questionario.forEach(q => {
      addMsg("caipo", q.perguntaTexto);
      if(q.respostaValor) addMsg("user", q.respostaValor);
    });
  }
}

function addMsg(quem, texto){
  const cont = document.getElementById("chat-messages");
  if(!cont) return;
  const div = document.createElement("div");
  div.className = "msg " + quem;
  div.innerHTML = `<div class="bubble">${texto}</div>`;
  cont.appendChild(div);
  cont.scrollTop = cont.scrollHeight;
}

function getRespostaSalva(indice){
  const user = getUsuarioLogado();
  if(!user || !user.dados.questionario) return "";
  const q = user.dados.questionario[indice];
  return q ? q.respostaValor : "";
}

function renderizarPergunta(){
  const p = PERGUNTAS[perguntaAtual];
  const qt = document.getElementById("question-text");
  if(!qt) return;
  qt.textContent = p.texto;
  const progresso = ((perguntaAtual+1)/PERGUNTAS.length)*100;
  document.getElementById("progress-fill").style.width = progresso + "%";
  document.getElementById("progress-text").textContent = `Pergunta ${perguntaAtual+1} de ${PERGUNTAS.length}`;

  const area = document.getElementById("options-area");
  area.innerHTML = "";
  respostaTemporaria = getRespostaSalva(perguntaAtual);

  if(p.tipo === "texto"){
    const input = document.createElement("input");
    input.type = "text"; input.className = "text-answer";
    input.placeholder = "Digite sua resposta...";
    input.value = respostaTemporaria || "";
    input.addEventListener("input", e => { respostaTemporaria = e.target.value.trim(); });
    area.appendChild(input);
    setTimeout(()=>input.focus(), 50);
  } else if(p.tipo === "checkbox"){
    // Múltipla escolha — resposta salva como "A, B, C"
    const dica = document.createElement("div");
    dica.style.cssText = "font-size:.78rem;color:var(--accent);margin-bottom:8px";
    dica.innerHTML = '<i class="fas fa-hand-pointer"></i> Você pode escolher mais de uma opção';
    area.appendChild(dica);

    const selecionadas = respostaTemporaria
      ? respostaTemporaria.split(",").map(s=>s.trim()).filter(Boolean)
      : [];

    p.opcoes.forEach(opt=>{
      const isSel = selecionadas.includes(opt);
      const label = document.createElement("label");
      label.className = "option" + (isSel ? " selected" : "");
      label.innerHTML = `<input type="checkbox" value="${opt}" ${isSel?"checked":""}/> <span>${opt}</span>`;
      label.addEventListener("click", (e)=>{
        if(e.target.tagName !== "INPUT"){
          const chk = label.querySelector("input");
          chk.checked = !chk.checked;
        }
        const marcadas = [...area.querySelectorAll('input[type="checkbox"]')]
          .filter(c=>c.checked).map(c=>c.value);
        respostaTemporaria = marcadas.join(", ");
        area.querySelectorAll(".option").forEach(o=>{
          const inp = o.querySelector("input");
          o.classList.toggle("selected", inp.checked);
        });
      });
      area.appendChild(label);
    });
  } else {
    // radio (escolha única)
    p.opcoes.forEach(opt=>{
      const label = document.createElement("label");
      label.className = "option" + (respostaTemporaria===opt ? " selected" : "");
      label.innerHTML = `<input type="radio" name="q${perguntaAtual}" value="${opt}" ${respostaTemporaria===opt?"checked":""}/> <span>${opt}</span>`;
      label.addEventListener("click", ()=>{
        respostaTemporaria = opt;
        area.querySelectorAll(".option").forEach(o=>o.classList.remove("selected"));
        label.classList.add("selected");
        label.querySelector("input").checked = true;
      });
      area.appendChild(label);
    });
  }

  document.getElementById("btn-anterior").disabled = perguntaAtual === 0;
  const btnProx = document.getElementById("btn-proximo");
  if(perguntaAtual === PERGUNTAS.length-1){
    btnProx.innerHTML = 'Finalizar <i class="fas fa-check"></i>';
  } else {
    btnProx.innerHTML = 'Próximo <i class="fas fa-arrow-right"></i>';
  }
}

function salvarRespostaAtual(){
  if(!respostaTemporaria) return false;
  const p = PERGUNTAS[perguntaAtual];
  updateUsuarioLogado(u=>{
    ensureDadosShape(u);
    u.dados.questionario[perguntaAtual] = {
      perguntaTexto: p.texto,
      respostaValor: respostaTemporaria
    };
    if(perguntaAtual === 0 && respostaTemporaria){
      u.nome = respostaTemporaria;
    }
  });
  if(perguntaAtual === 0){
    document.querySelectorAll(".user-nome").forEach(el => el.textContent = respostaTemporaria);
  }
  return true;
}

function mudarPergunta(direcao){
  if(direcao > 0){
    if(!respostaTemporaria){
      toast("Por favor, responda antes de avançar.","warning"); return;
    }
    salvarRespostaAtual();
    addMsg("caipo", PERGUNTAS[perguntaAtual].texto);
    addMsg("user", respostaTemporaria);

    if(perguntaAtual === PERGUNTAS.length-1){
      updateUsuarioLogado(u=>{ ensureDadosShape(u); u.dados.questionarioConcluido = true; });
      const user = getUsuarioLogado();
      addMsg("caipo", `Uhu! Agora já te conheço melhor, ${user.nome} 🐧 Vamos organizar sua rotina!`);
      toast("Questionário concluído! 🎉 Vamos montar seu cronograma.");
      setTimeout(()=>{
        carregarCronograma();
        mostrarTela("tela-cronograma");
      }, 1500);
      return;
    }
    const msg = MSGS_CAIPO[Math.floor(Math.random()*MSGS_CAIPO.length)];
    addMsg("caipo", msg);
    perguntaAtual++;
  } else {
    if(perguntaAtual === 0) return;
    if(respostaTemporaria) salvarRespostaAtual();
    perguntaAtual--;
  }
  renderizarPergunta();
}

function restaurarAreaPerguntas(){
  const qa = document.getElementById("question-area");
  if(!qa) return;
  qa.innerHTML = `
    <div class="question-text" id="question-text"></div>
    <div class="options" id="options-area"></div>
    <div class="nav-buttons">
      <button class="btn btn-ghost" id="btn-anterior"><i class="fas fa-arrow-left"></i> Anterior</button>
      <button class="btn btn-primary" id="btn-proximo">Próximo <i class="fas fa-arrow-right"></i></button>
    </div>`;
  document.getElementById("btn-anterior").addEventListener("click", ()=>mudarPergunta(-1));
  document.getElementById("btn-proximo").addEventListener("click", ()=>mudarPergunta(1));
}

/* =========================================================
   CRONOGRAMA
   ========================================================= */
function carregarCronograma(){
  const user = getUsuarioLogado(); if(!user) return;
  ensureDadosShape(user);
  document.getElementById("tempo-diario").value = user.dados.tempoDiario || 120;
  if(user.dados.diaAcordar) document.getElementById("dia-acordar").value = user.dados.diaAcordar;
  if(user.dados.diaDormir) document.getElementById("dia-dormir").value = user.dados.diaDormir;
  if(user.dados.diaInicio) document.getElementById("dia-inicio").value = user.dados.diaInicio;
  if(user.dados.diaFim) document.getElementById("dia-fim").value = user.dados.diaFim;
  if(user.dados.blocoEstudo) document.getElementById("bloco-estudo").value = user.dados.blocoEstudo;
  if(user.dados.blocoPausa) document.getElementById("bloco-pausa").value = user.dados.blocoPausa;

  renderizarMaterias();
  renderizarCompromissos();
  atualizarCronograma();
  atualizarResumoJanela();

  if(user.dados.agendaGerada && user.dados.agendaGerada.length && user.dados.materias.length){
    gerarCronogramaFisico();
  } else {
    document.getElementById("agenda-resultado").innerHTML = '<div class="empty-msg">Defina seu horário e clique em "Gerar cronograma do dia" para ver sua agenda completa.</div>';
  }
}

document.getElementById("btn-add-materia").addEventListener("click", ()=>{
  const nome = document.getElementById("mat-nome").value.trim();
  const peso = parseInt(document.getElementById("mat-peso").value,10);
  if(!nome){ toast("Informe o nome da matéria.","error"); return; }
  if(!peso || peso<1 || peso>10){ toast("Peso deve estar entre 1 e 10.","error"); return; }
  updateUsuarioLogado(u=>{ ensureDadosShape(u); u.dados.materias.push({ nome, peso }); });
  document.getElementById("mat-nome").value = "";
  document.getElementById("mat-peso").value = "";
  document.getElementById("mat-nome").focus();
  renderizarMaterias();
  atualizarCronograma();
  toast("Matéria adicionada!");
});

document.getElementById("mat-peso").addEventListener("keydown", e=>{
  if(e.key === "Enter") document.getElementById("btn-add-materia").click();
});
document.getElementById("mat-nome").addEventListener("keydown", e=>{
  if(e.key === "Enter") document.getElementById("mat-peso").focus();
});

function renderizarMaterias(){
  const user = getUsuarioLogado();
  const cont = document.getElementById("lista-materias");
  cont.innerHTML = "";
  const mats = (user && user.dados.materias) || [];
  if(!mats.length){
    cont.innerHTML = '<div class="empty-msg">Nenhuma matéria adicionada ainda.</div>';
    return;
  }
  mats.forEach((m,i)=>{
    const div = document.createElement("div");
    div.className = "list-item";
    div.innerHTML = `<div class="info"><i class="fas fa-book" style="color:var(--accent);margin-right:8px"></i>${m.nome} <span class="badge">peso ${m.peso}</span></div>
                     <button class="btn-icon" title="Remover"><i class="fas fa-trash"></i></button>`;
    div.querySelector("button").addEventListener("click",()=>{
      updateUsuarioLogado(u=>{ u.dados.materias.splice(i,1); });
      renderizarMaterias();
      atualizarCronograma();
      toast("Matéria removida.");
    });
    cont.appendChild(div);
  });
}

document.getElementById("btn-add-comp").addEventListener("click", ()=>{
  const nome = document.getElementById("comp-nome").value.trim();
  const tipo = document.getElementById("comp-tipo").value || "outro";
  const inicio = document.getElementById("comp-inicio").value;
  const fim = document.getElementById("comp-fim").value;
  if(!nome){ toast("Informe o nome do compromisso.","error"); return; }
  if(!inicio || !fim){ toast("Informe as horas de início e fim.","error"); return; }
  if(inicio >= fim){ toast("Horário de início deve ser antes do fim.","error"); return; }
  updateUsuarioLogado(u=>{ ensureDadosShape(u); u.dados.compromissos.push({ nome, tipo, inicio, fim }); });
  document.getElementById("comp-nome").value = "";
  document.getElementById("comp-inicio").value = "";
  document.getElementById("comp-fim").value = "";
  renderizarCompromissos();
  const user = getUsuarioLogado();
  if(user && user.dados.agendaGerada && user.dados.materias.length) gerarCronogramaFisico();
  toast("Adicionado ao seu dia!");
});

function renderizarCompromissos(){
  const user = getUsuarioLogado();
  const lista = (user && user.dados.compromissos) || [];
  const cont = document.getElementById("lista-compromissos");
  cont.innerHTML = "";
  if(typeof atualizarResumoJanela === "function") atualizarResumoJanela();
  if(!lista.length){
    cont.innerHTML = '<div class="empty-msg">Nenhum compromisso adicionado.</div>';
    return;
  }
  const tipoIcones = {
    aula:"📚", trabalho:"💼", refeicao:"🍽️", esporte:"🏃",
    transporte:"🚌", lazer:"🎮", outro:"📌"
  };
  const sorted = [...lista].map((c,idxOrig)=>({...c,idxOrig})).sort((a,b)=>a.inicio.localeCompare(b.inicio));
  sorted.forEach(c=>{
    const div = document.createElement("div");
    div.className = "list-item";
    const ico = tipoIcones[c.tipo] || "📌";
    div.innerHTML = `<div class="info"><span style="margin-right:8px">${ico}</span>${c.nome} – <strong>${c.inicio}</strong> às <strong>${c.fim}</strong></div>
                     <button class="btn-icon" title="Remover"><i class="fas fa-trash"></i></button>`;
    div.querySelector("button").addEventListener("click",()=>{
      updateUsuarioLogado(u=>{ u.dados.compromissos.splice(c.idxOrig,1); });
      renderizarCompromissos();
      const user = getUsuarioLogado();
      if(user && user.dados.agendaGerada && user.dados.materias.length) gerarCronogramaFisico();
      toast("Removido do seu dia.");
    });
    cont.appendChild(div);
  });
}

document.getElementById("tempo-diario").addEventListener("input", e=>{
  let v = parseInt(e.target.value,10);
  if(isNaN(v)) return;
  if(v<30) v=30; if(v>480) v=480;
  updateUsuarioLogado(u=>{ ensureDadosShape(u); u.dados.tempoDiario = v; });
  atualizarCronograma();
});

function atualizarCronograma(){
  const user = getUsuarioLogado();
  const cont = document.getElementById("cronograma-sugerido");
  cont.innerHTML = "";
  if(!user) return;
  const mats = user.dados.materias || [];
  if(!mats.length){
    cont.innerHTML = '<div class="empty-msg">Adicione matérias para ver a sugestão.</div>';
    return;
  }
  const tempo = user.dados.tempoDiario || 120;
  const somaPesos = mats.reduce((s,m)=>s + (m.peso||0), 0);
  if(somaPesos === 0){ cont.innerHTML = '<div class="empty-msg">Pesos inválidos.</div>'; return; }
  const ordenadas = [...mats].sort((a,b)=>b.peso-a.peso);
  ordenadas.forEach(m=>{
    const minutos = Math.round((m.peso / somaPesos) * tempo);
    const div = document.createElement("div");
    div.className = "schedule-item";
    div.innerHTML = `<div><i class="fas fa-book-open" style="color:var(--accent);margin-right:8px"></i>${m.nome} <span class="badge">peso ${m.peso}</span></div>
                     <span class="min">${minutos} min</span>`;
    cont.appendChild(div);
  });
}

document.getElementById("btn-voltar-quest").addEventListener("click", ()=>{
  if(!confirm("Tem certeza que deseja refazer o questionário? Suas respostas serão mantidas, mas você poderá editá-las.")) return;
  updateUsuarioLogado(u=>{ ensureDadosShape(u); u.dados.questionarioConcluido = false; });
  carregarQuestionario();
  mostrarTela("tela-questionario");
});

/* =========================================================
   GERADOR DE CRONOGRAMA FÍSICO
   ========================================================= */
function timeToMin(t){
  if(!t) return 0;
  const [h,m] = t.split(":").map(Number);
  return h*60 + m;
}
function minToTime(min){
  min = Math.max(0, Math.min(24*60-1, min));
  const h = Math.floor(min/60);
  const m = min % 60;
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
}
function fmtDur(min){
  if(min < 60) return `${min} min`;
  const h = Math.floor(min/60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

function atualizarResumoJanela(){
  const ini = document.getElementById("dia-inicio").value;
  const fim = document.getElementById("dia-fim").value;
  const resumo = document.getElementById("resumo-janela");
  if(!resumo) return;
  if(!ini || !fim){ resumo.innerHTML = ""; return; }
  const iniMin = timeToMin(ini);
  const fimMin = timeToMin(fim);
  if(fimMin <= iniMin){
    resumo.innerHTML = '<i class="fas fa-triangle-exclamation" style="color:var(--error)"></i> O horário de término deve ser depois do início.';
    return;
  }
  const totalMin = fimMin - iniMin;
  const user = getUsuarioLogado();
  let tempoComps = 0;
  if(user && user.dados.compromissos){
    user.dados.compromissos.forEach(c=>{
      const cIni = Math.max(iniMin, timeToMin(c.inicio));
      const cFim = Math.min(fimMin, timeToMin(c.fim));
      if(cFim > cIni) tempoComps += (cFim - cIni);
    });
  }
  const livre = totalMin - tempoComps;
  let html = `<i class="fas fa-circle-info"></i> Janela de estudo: <strong>${ini}</strong> às <strong>${fim}</strong> — <strong>${fmtDur(totalMin)}</strong>.`;
  if(tempoComps > 0){
    html += `<br><strong>${fmtDur(tempoComps)}</strong> ocupados com compromissos. Sobram <strong style="color:var(--success)">${fmtDur(livre)}</strong> para estudar.`;
  }
  resumo.innerHTML = html;
}

function gerarCronogramaFisico(){
  const user = getUsuarioLogado();
  if(!user) return;
  ensureDadosShape(user);

  const acordar = document.getElementById("dia-acordar").value || "07:00";
  const dormir = document.getElementById("dia-dormir").value || "23:00";
  const inicioDia = document.getElementById("dia-inicio").value || "14:00";
  const fimDia = document.getElementById("dia-fim").value || "18:00";
  const blocoEstudo = parseInt(document.getElementById("bloco-estudo").value,10) || 45;
  const blocoPausa = parseInt(document.getElementById("bloco-pausa").value,10) || 10;

  const acordarMin = timeToMin(acordar);
  const dormirMin = timeToMin(dormir);
  let inicioMin = timeToMin(inicioDia);
  let fimMin = timeToMin(fimDia);

  if(dormirMin <= acordarMin){
    toast("Hora de dormir deve ser depois da hora de acordar.","error"); return;
  }
  if(fimMin <= inicioMin){
    toast("O horário de término dos estudos deve ser depois do início.","error"); return;
  }
  if(fimMin - inicioMin < 15){
    toast("O período de estudo precisa ter pelo menos 15 minutos.","error"); return;
  }
  let aviso = false;
  if(inicioMin < acordarMin){ inicioMin = acordarMin; aviso = true; }
  if(fimMin > dormirMin){ fimMin = dormirMin; aviso = true; }
  if(fimMin - inicioMin < 15){
    toast("Ajuste os horários: o período de estudo ficou muito curto dentro do seu dia.","warning");
    return;
  }
  if(aviso){
    toast("Ajustamos seu horário de estudo para caber entre acordar e dormir.","warning");
    document.getElementById("dia-inicio").value = minToTime(inicioMin);
    document.getElementById("dia-fim").value = minToTime(fimMin);
  }

  const materias = (user.dados.materias || [])
    .map(m => ({ nome:m.nome, peso: parseInt(m.peso,10) || 1 }))
    .filter(m => m.nome);
  if(!materias.length){
    toast("Adicione matérias antes de gerar o cronograma.","warning");
    return;
  }
  const somaPesos = materias.reduce((s,m)=> s + (m.peso||0), 0);

  updateUsuarioLogado(u=>{
    ensureDadosShape(u);
    u.dados.diaAcordar = acordar;
    u.dados.diaDormir = dormir;
    u.dados.diaInicio = inicioDia;
    u.dados.diaFim = fimDia;
    u.dados.blocoEstudo = blocoEstudo;
    u.dados.blocoPausa = blocoPausa;
  });

  // PARTE 1: compromissos do dia inteiro
  const compsDia = [...(user.dados.compromissos || [])]
    .map(c => ({ nome:c.nome, tipo:c.tipo||"outro", ini:timeToMin(c.inicio), fim:timeToMin(c.fim) }))
    .filter(c => c.fim > acordarMin && c.ini < dormirMin)
    .map(c => ({ ...c, ini:Math.max(c.ini,acordarMin), fim:Math.min(c.fim,dormirMin) }))
    .sort((a,b)=> a.ini - b.ini);

  // PARTE 2: slots da janela de estudo
  const compsEstudo = compsDia
    .filter(c => c.fim > inicioMin && c.ini < fimMin)
    .map(c => ({ ...c, ini:Math.max(c.ini,inicioMin), fim:Math.min(c.fim,fimMin) }));

  const blocosEstudo = [];
  let cursor = inicioMin;
  compsEstudo.forEach(c => {
    if(c.ini > cursor){
      blocosEstudo.push({ tipo:"livre", ini:cursor, fim:c.ini });
    }
    blocosEstudo.push({ tipo:"compromisso", nome:c.nome, subtipo:c.tipo, ini:Math.max(c.ini,cursor), fim:c.fim });
    cursor = Math.max(cursor, c.fim);
  });
  if(cursor < fimMin){
    blocosEstudo.push({ tipo:"livre", ini:cursor, fim:fimMin });
  }

  const slotsEstudoJanela = [];
  blocosEstudo.forEach(b => {
    if(b.tipo === "compromisso"){
      slotsEstudoJanela.push({ tipo:"compromisso", nome:b.nome, subtipo:b.subtipo, ini:b.ini, fim:b.fim });
    } else {
      let pos = b.ini;
      let primeiro = true;
      while(pos < b.fim){
        const restante = b.fim - pos;
        if(primeiro || restante > blocoPausa + 10){
          const dur = Math.min(blocoEstudo, restante);
          if(dur < 10){
            slotsEstudoJanela.push({ tipo:"livre", ini:pos, fim:b.fim });
            break;
          }
          slotsEstudoJanela.push({ tipo:"estudo", ini:pos, fim:pos+dur, nome:null });
          pos += dur;
          primeiro = false;
          if(pos < b.fim){
            const durP = Math.min(blocoPausa, b.fim - pos);
            if(durP >= 5){
              slotsEstudoJanela.push({ tipo:"pausa", ini:pos, fim:pos+durP });
              pos += durP;
            } else {
              slotsEstudoJanela.push({ tipo:"livre", ini:pos, fim:b.fim });
              pos = b.fim;
            }
          }
        } else {
          slotsEstudoJanela.push({ tipo:"livre", ini:pos, fim:b.fim });
          pos = b.fim;
        }
      }
    }
  });

  // PARTE 3: montar dia inteiro
  function gerarPeriodoLivre(de, ate, compsPeriodo){
    const result = [];
    const compsNoPeriodo = compsPeriodo
      .filter(c => c.fim > de && c.ini < ate)
      .map(c => ({ ...c, ini:Math.max(c.ini,de), fim:Math.min(c.fim,ate) }))
      .sort((a,b)=> a.ini - b.ini);
    let cur = de;
    compsNoPeriodo.forEach(c => {
      if(c.ini > cur){
        result.push({ tipo:"livre", ini:cur, fim:c.ini });
      }
      result.push({ tipo:"compromisso", nome:c.nome, subtipo:c.tipo, ini:c.ini, fim:c.fim });
      cur = Math.max(cur, c.fim);
    });
    if(cur < ate){
      result.push({ tipo:"livre", ini:cur, fim:ate });
    }
    return result;
  }

  const slotsAntes = gerarPeriodoLivre(acordarMin, inicioMin, compsDia);
  const slotsDepois = gerarPeriodoLivre(fimMin, dormirMin, compsDia);
  const slots = [...slotsAntes, ...slotsEstudoJanela, ...slotsDepois];

  // PARTE 4: atribuir matérias aos slots de estudo, proporcional ao peso
  const slotsEstudo = slots.filter(s => s.tipo === "estudo");
  const totalSlotsEstudo = slotsEstudo.length;

  if(totalSlotsEstudo === 0){
    renderAgenda(slots, materias, somaPesos);
    toast("Não há tempo livre suficiente para blocos de estudo. Ajuste os horários.","warning");
    return;
  }

  let cotas = materias.map(m => ({
    nome: m.nome,
    peso: m.peso,
    cota: (m.peso / somaPesos) * totalSlotsEstudo
  }));
  let cotasInt = cotas.map(c => ({ ...c, int: Math.floor(c.cota), frac: c.cota - Math.floor(c.cota) }));
  let usados = cotasInt.reduce((s,c)=> s + c.int, 0);
  let sobra = totalSlotsEstudo - usados;
  cotasInt.sort((a,b)=> b.frac - a.frac);
  for(let i=0; i<sobra; i++){
    cotasInt[i % cotasInt.length].int++;
  }
  if(totalSlotsEstudo >= materias.length){
    cotasInt.forEach(c => { if(c.int === 0) c.int = 1; });
    let totalAgora = cotasInt.reduce((s,c)=> s + c.int, 0);
    while(totalAgora > totalSlotsEstudo){
      cotasInt.sort((a,b)=> b.int - a.int);
      cotasInt[0].int--;
      totalAgora--;
    }
  }

  cotasInt.sort((a,b)=> b.peso - a.peso);
  const fila = [];
  let restantes = cotasInt.map(c => ({...c}));
  while(restantes.some(c => c.int > 0)){
    for(const c of restantes){
      if(c.int > 0){
        fila.push(c.nome);
        c.int--;
      }
    }
  }

  let idx = 0;
  slots.forEach(s => {
    if(s.tipo === "estudo"){
      s.nome = fila[idx] || materias[0].nome;
      idx++;
    }
  });

  renderAgenda(slots, materias, somaPesos);
  toast("✨ Cronograma gerado com sucesso!");
}

function renderAgenda(slots, materias, somaPesos){
  const cont = document.getElementById("agenda-resultado");
  cont.innerHTML = "";

  if(!slots.length){
    cont.innerHTML = '<div class="empty-msg">Não foi possível gerar o cronograma.</div>';
    return;
  }

  const totalEstudo = slots.filter(s=>s.tipo==="estudo").reduce((s,b)=> s+(b.fim-b.ini), 0);
  const totalPausa = slots.filter(s=>s.tipo==="pausa").reduce((s,b)=> s+(b.fim-b.ini), 0);
  const totalComp = slots.filter(s=>s.tipo==="compromisso").reduce((s,b)=> s+(b.fim-b.ini), 0);
  const qtdBlocos = slots.filter(s=>s.tipo==="estudo").length;

  const summary = document.createElement("div");
  summary.className = "agenda-summary";
  summary.innerHTML = `
    <div class="summary-card"><span class="num">${qtdBlocos}</span><span class="lbl">Blocos de estudo</span></div>
    <div class="summary-card"><span class="num">${fmtDur(totalEstudo)}</span><span class="lbl">Total estudando</span></div>
    <div class="summary-card success"><span class="num">${fmtDur(totalPausa)}</span><span class="lbl">Total descanso</span></div>
    <div class="summary-card warning"><span class="num">${fmtDur(totalComp)}</span><span class="lbl">Compromissos</span></div>
  `;
  cont.appendChild(summary);

  const distribucao = {};
  slots.filter(s=>s.tipo==="estudo").forEach(s=>{
    distribucao[s.nome] = (distribucao[s.nome] || 0) + (s.fim - s.ini);
  });
  if(Object.keys(distribucao).length){
    const distDiv = document.createElement("div");
    distDiv.style.cssText = "margin-top:14px;padding:12px;background:var(--bg-input);border-radius:10px;border:1px solid var(--border-color)";
    distDiv.innerHTML = `<div style="font-size:.78rem;color:var(--text-secondary);text-transform:uppercase;margin-bottom:8px;letter-spacing:.5px"><i class="fas fa-chart-bar"></i> Tempo distribuído por matéria</div>`;
    Object.entries(distribucao).sort((a,b)=>b[1]-a[1]).forEach(([nome,min])=>{
      const mat = materias.find(m=>m.nome===nome);
      const peso = mat ? mat.peso : "-";
      const linha = document.createElement("div");
      linha.style.cssText = "display:flex;justify-content:space-between;font-size:.88rem;padding:4px 0";
      linha.innerHTML = `<span><i class="fas fa-book" style="color:var(--accent);margin-right:6px"></i>${nome} <span class="badge">peso ${peso}</span></span><strong>${fmtDur(min)}</strong>`;
      distDiv.appendChild(linha);
    });
    cont.appendChild(distDiv);
  }

  const titulo = document.createElement("div");
  titulo.style.cssText = "margin:18px 0 8px;font-size:.85rem;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.5px";
  titulo.innerHTML = `<i class="fas fa-list-ul"></i> Sua agenda detalhada`;
  cont.appendChild(titulo);

  const agenda = document.createElement("div");
  agenda.className = "agenda";

  const compIcones = {
    aula:'<i class="fas fa-chalkboard-teacher"></i>',
    trabalho:'<i class="fas fa-briefcase"></i>',
    refeicao:'<i class="fas fa-utensils"></i>',
    esporte:'<i class="fas fa-dumbbell"></i>',
    transporte:'<i class="fas fa-bus"></i>',
    lazer:'<i class="fas fa-gamepad"></i>',
    outro:'<i class="fas fa-calendar-check"></i>'
  };
  const compLabels = {
    aula:"Aula / Escola", trabalho:"Trabalho", refeicao:"Refeição",
    esporte:"Esporte / Treino", transporte:"Deslocamento", lazer:"Lazer", outro:"Compromisso"
  };

  slots.forEach(s => {
    const dur = s.fim - s.ini;
    const div = document.createElement("div");
    div.className = `agenda-block tipo-${s.tipo}`;

    let icon, titleText, sub = "";
    if(s.tipo === "estudo"){
      icon = '<i class="fas fa-book-open"></i>';
      titleText = `Estudar ${s.nome}`;
      sub = "Foco total 💪";
    } else if(s.tipo === "pausa"){
      icon = '<i class="fas fa-mug-hot"></i>';
      titleText = `Pausa para descansar`;
      sub = "Levante, beba água, respire";
    } else if(s.tipo === "compromisso"){
      icon = compIcones[s.subtipo] || compIcones.outro;
      titleText = s.nome;
      sub = compLabels[s.subtipo] || "Compromisso fixo";
    } else {
      icon = '<i class="fas fa-circle-half-stroke"></i>';
      titleText = `Tempo livre`;
      sub = "Use como preferir 😌";
    }

    div.innerHTML = `
      <div class="agenda-time">${minToTime(s.ini)}<br>${minToTime(s.fim)}</div>
      <div class="agenda-content">
        <div class="agenda-icon">${icon}</div>
        <div style="min-width:0">
          <div class="agenda-title">${titleText}</div>
          <div class="agenda-sub">${sub}</div>
        </div>
      </div>
      <div class="agenda-duration">${fmtDur(dur)}</div>
    `;
    agenda.appendChild(div);
  });
  cont.appendChild(agenda);

  updateUsuarioLogado(u=>{
    ensureDadosShape(u);
    u.dados.agendaGerada = slots;
  });
}

document.getElementById("btn-gerar-cronograma").addEventListener("click", gerarCronogramaFisico);

["dia-inicio","dia-fim"].forEach(id=>{
  document.getElementById(id).addEventListener("input", atualizarResumoJanela);
});

document.getElementById("btn-ir-pomodoro").addEventListener("click", ()=>{
  const user = getUsuarioLogado();
  if(!user.dados.materias || !user.dados.materias.length){
    toast("Adicione ao menos uma matéria antes de começar o Pomodoro.","warning");
    return;
  }
  carregarPomodoro();
  mostrarTela("tela-pomodoro");
});

/* =========================================================
   POMODORO
   ========================================================= */
function carregarPomodoro(){
  const user = getUsuarioLogado(); if(!user) return;
  ensureDadosShape(user);

  pomo.config = { ...user.dados.pomoConfig };
  document.getElementById("cfg-focus").value = pomo.config.focus;
  document.getElementById("cfg-break").value = pomo.config.break;
  document.getElementById("cfg-long").value = pomo.config.long;

  pomo.completedToday = user.dados.pomodoros || 0;
  pomo.totalFocusMin = user.dados.tempoFocoTotal || 0;

  const sel = document.getElementById("pomo-materia");
  sel.innerHTML = '<option value="">Selecione uma matéria...</option>';
  (user.dados.materias || []).forEach(m=>{
    const op = document.createElement("option");
    op.value = m.nome;
    op.textContent = `${m.nome} (peso ${m.peso})`;
    sel.appendChild(op);
  });
  if(user.dados.materias && user.dados.materias.length){
    const top = [...user.dados.materias].sort((a,b)=>b.peso-a.peso)[0];
    sel.value = top.nome;
  }

  resetTimer(false);
  atualizarPomoUI();
}

function getModeMinutes(){
  if(pomo.mode === "focus") return pomo.config.focus;
  if(pomo.mode === "break") return pomo.config.break;
  return pomo.config.long;
}

function setMode(mode){
  pomo.mode = mode;
  document.querySelectorAll(".mode-btn").forEach(b=>{
    b.classList.toggle("active", b.dataset.mode === mode);
  });
  const ring = document.getElementById("ring-progress");
  ring.classList.remove("break","long-break");
  if(mode === "break") ring.classList.add("break");
  if(mode === "longBreak") ring.classList.add("long-break");
  document.getElementById("timer-mode-label").textContent =
    mode === "focus" ? "Foco" : mode === "break" ? "Pausa curta" : "Pausa longa";
  resetTimer(false);
}

function resetTimer(notify=true){
  stopTimer();
  pomo.total = getModeMinutes() * 60;
  pomo.remaining = pomo.total;
  atualizarPomoUI();
  if(notify) toast("Timer resetado.","warning");
}

function startTimer(){
  if(pomo.running) return;
  if(pomo.mode === "focus" && !document.getElementById("pomo-materia").value){
    toast("Selecione uma matéria para focar.","warning");
    return;
  }
  pomo.running = true;
  document.getElementById("btn-start").disabled = true;
  document.getElementById("btn-pause").disabled = false;
  document.getElementById("timer-display").classList.add("running");
  pomo.intervalId = setInterval(()=>{
    pomo.remaining--;
    if(pomo.remaining <= 0){
      stopTimer();
      onTimerComplete();
    }
    atualizarPomoUI();
  }, 1000);
}

function pauseTimer(){
  if(!pomo.running) return;
  stopTimer();
  toast("Timer pausado.","warning");
}

function stopTimer(){
  pomo.running = false;
  if(pomo.intervalId){ clearInterval(pomo.intervalId); pomo.intervalId = null; }
  document.getElementById("btn-start").disabled = false;
  document.getElementById("btn-pause").disabled = true;
  document.getElementById("timer-display").classList.remove("running");
}

function onTimerComplete(){
  try{ document.getElementById("audio-bell").play(); }catch(e){}
  if(pomo.mode === "focus"){
    pomo.completedToday++;
    pomo.totalFocusMin += pomo.config.focus;
    updateUsuarioLogado(u=>{
      ensureDadosShape(u);
      u.dados.pomodoros = pomo.completedToday;
      u.dados.tempoFocoTotal = pomo.totalFocusMin;
    });
    toast("🍅 Pomodoro concluído! Hora de uma pausa.");
    if(pomo.cycle >= 4){
      pomo.cycle = 1;
      setMode("longBreak");
    } else {
      pomo.cycle++;
      setMode("break");
    }
  } else {
    toast("Pausa terminada! Bora estudar 💪");
    setMode("focus");
  }
  atualizarPomoUI();
}

function atualizarPomoUI(){
  const min = Math.floor(pomo.remaining / 60);
  const sec = pomo.remaining % 60;
  const txt = `${String(min).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
  document.getElementById("timer-display").textContent = txt;
  const circumference = 2 * Math.PI * 130;
  const progress = pomo.total > 0 ? (pomo.remaining / pomo.total) : 0;
  const offset = circumference * (1 - progress);
  const ring = document.getElementById("ring-progress");
  ring.setAttribute("stroke-dasharray", circumference);
  ring.setAttribute("stroke-dashoffset", offset);

  document.getElementById("pomos-completos").textContent = pomo.completedToday;
  document.getElementById("ciclo-atual").textContent = `${pomo.cycle} / 4`;
  document.getElementById("tempo-total").textContent = `${pomo.totalFocusMin} min`;

  atualizarStats();
}

document.getElementById("btn-start").addEventListener("click", startTimer);
document.getElementById("btn-pause").addEventListener("click", pauseTimer);
document.getElementById("btn-reset-timer").addEventListener("click", ()=>resetTimer(true));

document.querySelectorAll(".mode-btn").forEach(b=>{
  b.addEventListener("click", ()=>{
    if(pomo.running){
      if(!confirm("Trocar de modo vai interromper o timer atual. Deseja continuar?")) return;
      stopTimer();
    }
    setMode(b.dataset.mode);
  });
});

["cfg-focus","cfg-break","cfg-long"].forEach(id=>{
  document.getElementById(id).addEventListener("input", e=>{
    let v = parseInt(e.target.value,10);
    if(isNaN(v) || v<1) return;
    const key = id === "cfg-focus" ? "focus" : id === "cfg-break" ? "break" : "long";
    pomo.config[key] = v;
    updateUsuarioLogado(u=>{ ensureDadosShape(u); u.dados.pomoConfig = {...pomo.config}; });
    if(!pomo.running) resetTimer(false);
  });
});

document.getElementById("btn-voltar-crono-icon").addEventListener("click", ()=>{
  if(pomo.running){
    if(!confirm("O timer está rodando. Sair vai pausá-lo. Continuar?")) return;
    stopTimer();
  }
  carregarCronograma();
  mostrarTela("tela-cronograma");
});

/* =========================================================
   SIDE MENU
   ========================================================= */
const overlay = document.getElementById("overlay");
const sidePanel = document.getElementById("side-panel");

function abrirMenu(){ overlay.classList.add("open"); sidePanel.classList.add("open"); }
function fecharMenu(){ overlay.classList.remove("open"); sidePanel.classList.remove("open"); }

document.querySelectorAll("[data-open-menu]").forEach(b=>b.addEventListener("click", abrirMenu));
document.getElementById("btn-fechar-menu").addEventListener("click", fecharMenu);
overlay.addEventListener("click", fecharMenu);
document.addEventListener("keydown", e=>{ if(e.key === "Escape") fecharMenu(); });

document.querySelectorAll(".nav-item[data-nav]").forEach(item=>{
  item.addEventListener("click", ()=>{
    const dest = item.dataset.nav;
    const user = getUsuarioLogado();
    if(dest === "tela-pomodoro" && (!user.dados.materias || !user.dados.materias.length)){
      toast("Adicione matérias antes de ir para o Pomodoro.","warning");
      return;
    }
    fecharMenu();
    if(dest === "tela-questionario") carregarQuestionario();
    if(dest === "tela-cronograma") carregarCronograma();
    if(dest === "tela-pomodoro") carregarPomodoro();
    mostrarTela(dest);
  });
});

function atualizarStats(){
  const user = getUsuarioLogado();
  if(!user) return;
  ensureDadosShape(user);
  const m = document.getElementById("stat-materias");
  const c = document.getElementById("stat-compromissos");
  const p = document.getElementById("stat-pomos");
  if(m) m.textContent = user.dados.materias.length;
  if(c) c.textContent = user.dados.compromissos.length;
  if(p) p.textContent = user.dados.pomodoros || 0;
}

/* ---- LOGOUT / RESET ---- */
document.getElementById("btn-logout").addEventListener("click", ()=>{
  stopTimer();
  localStorage.removeItem("usuarioLogado");
  fecharMenu();
  toast("Você saiu da conta.");
  mostrarTela("tela-login");
  document.getElementById("form-login").reset();
});

document.getElementById("btn-reset").addEventListener("click", ()=>{
  if(!confirm("Tem certeza que deseja apagar todos os seus dados (questionário, matérias, compromissos, pomodoros)?")) return;
  stopTimer();
  updateUsuarioLogado(u=>{
    u.dados = {};
    ensureDadosShape(u);
  });
  toast("Dados limpos com sucesso!");
  fecharMenu();
  entrarApp();
});

/* =========================================================
   INIT
   ========================================================= */
(function init(){
  if(getUsuarioLogadoEmail() && getUsuarioLogado()){
    entrarApp();
  } else {
    mostrarTela("tela-login");
  }
})();
