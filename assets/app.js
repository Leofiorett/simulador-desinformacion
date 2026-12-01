(function () {
  const depth = parseInt(document.body.dataset.depth || "0", 10);
  const ROOT = "../".repeat(depth);

  /* ===== buscador global ===== */
  let INDEX = null;
  const over = document.getElementById("sover");
  const inp = document.getElementById("sinput");
  const res = document.getElementById("sresults");

  async function loadIndex() {
    if (INDEX) return INDEX;
    const r = await fetch(ROOT + "search.json");
    INDEX = await r.json();
    return INDEX;
  }

  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function render(q, items) {
    const terms = norm(q).split(/\s+/).filter(Boolean);
    const scored = [];
    for (const it of items) {
      const hay = norm(it.id + " " + it.n + " " + it.t + " " + it.s);
      if (!terms.every(t => hay.includes(t))) continue;
      let score = 0;
      if (norm(it.id).startsWith(terms[0])) score += 100;
      if (norm(it.n).includes(terms[0])) score += 40;
      scored.push([score, it]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    const top = scored.slice(0, 25);
    res.innerHTML = top.length ? top.map(([_, it]) =>
      `<a class="sr" href="${ROOT}${it.u}"><span class="stype">${it.t}</span>` +
      `<span class="sid" style="color:${it.c}">${it.id}</span><span class="stitle">${it.n}</span>` +
      `<span class="ssnip">${(it.s || "").slice(0, 110)}</span></a>`
    ).join("") : `<div class="sr"><span class="ssnip">Sin resultados para “${q}”</span></div>`;
  }

  async function doSearch() {
    const q = inp.value.trim();
    if (q.length < 2) { res.innerHTML = ""; return; }
    render(q, await loadIndex());
  }

  window.openSearch = function () {
    over.hidden = false;
    inp.focus();
    inp.select();
  };
  function closeSearch() { over.hidden = true; }

  document.addEventListener("keydown", e => {
    if (e.key === "/" && !over.contains(e.target) && e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA") {
      e.preventDefault(); openSearch();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault(); openSearch();
    } else if (e.key === "Escape") closeSearch();
  });
  over.addEventListener("click", e => { if (e.target === over) closeSearch(); });

  let tmr = null;
  inp.addEventListener("input", () => {
    clearTimeout(tmr);
    tmr = setTimeout(doSearch, 120);
  });
  inp.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      const first = res.querySelector("a.sr");
      if (first) location.href = first.getAttribute("href");
    }
  });

  /* ===== filtros de tablas y chips ===== */
  function hookFilter(inputId, rowSel, textFn) {
    const f = document.getElementById(inputId);
    if (!f) return;
    f.addEventListener("input", () => {
      const q = norm(f.value);
      document.querySelectorAll(rowSel).forEach(el => {
        el.style.display = norm(textFn(el)).includes(q) ? "" : "none";
      });
    });
  }
  hookFilter("ftech", "#tbl-tech tbody tr", el => el.textContent);
  hookFilter("fchip", ".mgroup .tech-item", el => el.textContent);
})();

/* ===== creador de escenarios ===== */
const LS_KEY = "disarm_escenarios_v1";
function getMine(){ try{return JSON.parse(localStorage.getItem(LS_KEY)||"[]")}catch(e){return[]} }
function setMine(a){ localStorage.setItem(LS_KEY, JSON.stringify(a)); }
const AUTO_A = {plan:["Definir objetivo estratégico.","Seleccionar y segmentar al público.","Mapear fisuras y vacíos de datos."],
 prep:["Diseñar la narrativa falsa.","Producir contenido (artículos, imágenes, video).","Montar cuentas, granjas y expertos falsos."],
 exec:["Lanzamiento coordinado e inundación inicial.","Amplificación con bots, trolls e influencers.","Explotar el vacío informativo del evento."],
 eval:["Medir alcance y sentimiento.","Reforzar la variante más efectiva.","Persistir a largo plazo."]};
const AUTO_D = {plan:["Limitar la recolección de datos del público.","Inoculación preventiva sobre el tema.","Monitoreo temprano de fisuras propias."],
 prep:["Publicar información trazable con procedencia.","Fricción de cuentas + honeypots de coordinación.","Acuerdos previos con plataformas y verificadores."],
 exec:["Contranarrativa rápida basada en hechos.","Ahogar hashtags hostiles; fricción al compartir.","Proteger a verificadores del acoso."],
 eval:["Medir reducción real de alcance.","Desmentidos vivos actualizados.","Alfabetización mediática sostenida."]};

function lines(v){ return v.split(/\n+/).map(s=>s.trim()).filter(Boolean); }

function collectForm(){
  const g=id=>{const el=document.getElementById(id);return el?el.value.trim():"";};
  const ph={};
  ["plan","prep","exec","eval"].forEach(p=>{
    const a=lines(g("c_a_"+p)), d=lines(g("c_d_"+p));
    ph[p]={a:a.length?a:AUTO_A[p], d:d.length?d:AUTO_D[p]};
  });
  return {titulo:g("c_titulo")||"Escenario sin título", icono:g("c_icono")||"🎯",
    dominio:g("c_dominio")||"General", actor:g("c_actor")||"Actor simulado",
    objetivo:g("c_objetivo"), publico:g("c_publico"), narrativa:g("c_narrativa"),
    evento:g("c_evento"), canales:g("c_canales"),
    efecto:g("c_efecto")||"", fases:ph, creado:new Date().toISOString()};
}

function saveScenario(){
  const s=collectForm();
  if(!s.objetivo){alert("Completá al menos el objetivo del adversario.");return false;}
  const all=getMine(); all.push(s); setMine(all); renderMine(); alert("Escenario guardado ✔"); return false;
}
function exportScenarios(){
  const blob=new Blob([JSON.stringify(getMine(),null,2)],{type:"application/json"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
  a.download="escenarios_disarm.json"; a.click();
}
function importPrompt(){
  const t=prompt("Pegá acá el JSON de escenarios a importar:");
  if(!t)return;
  try{
    let arr=JSON.parse(t); if(!Array.isArray(arr))arr=[arr];
    setMine(getMine().concat(arr)); renderMine(); alert("Importados: "+arr.length);
  }catch(e){alert("JSON inválido");}
}
function delScenario(i){ if(confirm("¿Eliminar este escenario?")){const a=getMine();a.splice(i,1);setMine(a);renderMine();} }

function renderMine(){
  const box=document.getElementById("myscenarios"); if(!box)return;
  const all=getMine();
  box.innerHTML = all.length ? "" : '<p class="small">Todavía no guardaste escenarios propios.</p>';
  all.forEach((s,i)=>{
    const d=document.createElement("details"); d.className="excard myscen";
    const fases=["plan","prep","exec","eval"], names={plan:"Planificar",prep:"Preparar",exec:"Ejecutar",eval:"Evaluar"};
    let inner=`<summary><span class="exico">${s.icono||"🎯"}</span> <b>${s.titulo}</b>
      <button class="del" onclick="event.preventDefault();delScenario(${i})">✕</button></summary><div class="mybody">
      <p><b>Dominio:</b> ${s.dominio||"—"} · <b>Actor:</b> ${s.actor||"—"}</p>
      <p><b>Objetivo:</b> ${s.objetivo||"—"}</p>${s.efecto?`<p><b>Efecto:</b> ${s.efecto}</p>`:""}`;
    fases.forEach(f=>{
      inner+=`<div class="gduel"><div class="gcard gred"><h3>🔴 ${names[f]}</h3><ol>${(s.fases[f].a).map(x=>`<li>${x}</li>`).join("")}</ol></div>
      <div class="gcard gblue"><h3>🔵 ${names[f]}</h3><ol>${(s.fases[f].d).map(x=>`<li>${x}</li>`).join("")}</ol></div></div>`;
    });
    d.innerHTML=inner+"</div>"; box.appendChild(d);
  });
}
renderMine();

/* ===== simulación ataque→contramedida ===== */
function simCounters(){
  const all=document.querySelectorAll(".atk-step").length;
  const done=document.querySelectorAll(".atk-step.executed").length;
  const cont=document.querySelectorAll(".def-step.revealed").length;
  const x=document.getElementById("simx"), n=document.getElementById("simn"),
        c=document.getElementById("simc"), v=document.getElementById("verdict");
  if(x) x.textContent=done;
  if(n) n.textContent=all;
  if(c) c.textContent=cont;
  if(v){
    if(done===0){v.textContent="SIMULACIÓN EN CURSO";v.style.color="var(--dim)";}
    else if(done<all){v.textContent="OPERACIÓN PARCIALMENTE CONTENIDA";v.style.color="var(--amber)";}
    else{v.textContent=cont===all?"OPERACIÓN NEUTRALIZADA AL 100%":"OPERACIÓN EJECUTADA — DEFENSAS INSUFICIENTES";
         v.style.color=cont===all?"var(--green)":"var(--red)";}
  }
}
function runStep(el){
  if(!el||el.classList.contains("executed"))return;
  el.classList.add("executed");
  const key=el.dataset.key,i=el.dataset.i;
  const def=document.getElementById("def-"+key+"-"+i);
  if(def){
    def.classList.add("revealed");
    const hint=def.closest(".gcard")?.querySelector(".defhint");
    if(hint)hint.style.display="none";
  }
  simCounters();
}
function runAllPhase(key,btn){
  document.querySelectorAll('.atk-step[data-key="'+key+'"]').forEach((el,idx)=>{
    if(el.classList.contains("executed"))return;
    setTimeout(()=>runStep(el),idx*650);
  });
  if(btn){btn.disabled=true;setTimeout(()=>btn.disabled=false,2600);}
}
function runAll(){
  document.querySelectorAll(".atk-step").forEach((el,idx)=>{
    if(!el.classList.contains("executed")) setTimeout(()=>runStep(el),idx*420);
  });
}
function resetSim(){
  document.querySelectorAll(".atk-step.executed").forEach(e=>e.classList.remove("executed"));
  document.querySelectorAll(".def-step.revealed").forEach(e=>e.classList.remove("revealed"));
  document.querySelectorAll(".defhint").forEach(h=>h.style.display="");
  simCounters();
}
document.addEventListener("DOMContentLoaded",simCounters);
