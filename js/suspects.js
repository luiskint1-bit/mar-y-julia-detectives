(() => {
  "use strict";
  const key=()=>"lhd_suspects_"+(window.GameCase?.current?.id||"fallback");
  const G=window.GameCase;
  const solution=G.current;
  const T=solution.timeText;
  const P=G.people;
  const places=G.places;
  const methods=G.methods;

  const motiveAdmissions={
    robo:"Lo de esa transferencia tiene explicación. Iba a devolver el dinero.",
    herencia:"Sí, sabía que iba a cambiar el testamento. Me enteré esta misma mañana.",
    venganza:"Escribí esa carta en caliente, después de una discusión. No significa nada.",
    despido:"Sí, me iba a despedir. Pero eso no quiere decir que yo le haya hecho nada."
  };

  // Las preguntas se construyen a partir del caso. Cada una tiene una respuesta
  // inicial (igual de neutra para todos) y, a veces, una respuesta "tardía" que
  // solo aparece cuando ya se ha encontrado la prueba que la provoca.
  const suspects=Object.keys(P).map(id=>{
    const p=P[id];
    const hasMotive=id===solution.suspect||id===solution.motiveHerring;
    const ownMotive=id===solution.suspect?solution.motive:solution.herringMotive;
    const motiveClueId=Object.keys(solution.meta).find(k=>solution.meta[k].type==="motive"&&solution.meta[k].person===id)||null;
    const lieClueId=Object.keys(solution.meta).find(k=>solution.meta[k].type==="liar-lie"&&solution.meta[k].person===id)||null;
    const lastSeen=solution.time-35-(p.name.length%9);
    const questions=[
      {id:"where",text:"¿Dónde estaba a las "+T+"?",answer:solution.statements[id],
        late:id===solution.suspect?{after:solution.evidence,answer:"Ya se lo he dicho. Si ese papel me pone en otro sitio, se equivoca."}
          :id===solution.liar?{after:lieClueId,answer:"Está bien, no les dije toda la verdad. "+p.excuse+". Pero a las "+T+" estaba "+places[solution.liarTrue].say+", pueden comprobarlo."}:null},
      {id:"last",text:"¿Cuándo vio por última vez al propietario?",answer:"En la cena, hacia las "+Math.floor(lastSeen/60)+":"+String(lastSeen%60).padStart(2,"0")+". Parecía preocupado, pero no me dijo por qué."},
      {id:"trouble",text:"¿Tenía algún problema con el propietario?",
        answer:hasMotive?"Nada importante. Lo normal en una casa así.":"No. Teníamos nuestras diferencias, como todo el mundo, pero nada serio.",
        late:hasMotive&&motiveClueId?{after:motiveClueId,answer:motiveAdmissions[ownMotive]}:null},
      {id:"noise",text:"¿Oyó o vio algo raro durante la noche?",
        answer:id===solution.witness?"Hacia las "+T+" oí un golpe seco por "+methods[solution.method].zone+", y después nada.":"Solo la tormenta. Llovía tanto que no se oía nada más."}
    ];
    return {id,name:p.name,role:p.role,initials:p.initials,relation:p.relation,motive:p.motive,
      alibi:solution.statements[id],questions};
  });

  let state={asked:{},presented:[],solved:false,formalAttempts:0,penaltyPoints:0,lastAccusationClues:null,provisional:null,finalScore:0};
  try{state=Object.assign(state,JSON.parse(localStorage.getItem(key())||"{}"));}catch(e){}
  function save(){try{localStorage.setItem(key(),JSON.stringify(state));}catch(e){}}
  function known(id){return !!id&&window.GameInvestigation.getClues().some(c=>c.id===id);}

  function ask(sid,qid){
    const s=suspects.find(x=>x.id===sid),q=s&&s.questions.find(x=>x.id===qid);
    if(!q)return null;
    state.asked[sid]=Array.from(new Set((state.asked[sid]||[]).concat(qid)));save();
    return (q.late&&known(q.late.after))?q.late.answer:q.answer;
  }

  function present(sid,cid){
    if(!cid)return {message:"Elegid primero una prueba del expediente y después pulsad PRESENTAR."};
    if(!known(cid))return {message:"Esa prueba todavía no consta en el expediente. Primero debéis encontrarla en la mansión."};
    const s=suspects.find(x=>x.id===sid);
    const meta=solution.meta[cid]||{};
    if(!s)return {message:"No se ha podido identificar al sospechoso."};
    const presentationKey=sid+":"+cid;
    if(state.presented.includes(presentationKey))return {message:"Ya le habéis mostrado esta prueba a "+s.name+". Elegid otra para contrastar su versión."};
    state.presented.push(presentationKey);save();
    const about=meta.person;
    if(about&&about!==sid)return {message:s.name+" lee la prueba y se encoge de hombros: «Eso habla de "+P[about].name+", no de mí»."};
    if(about===sid){
      if(meta.type==="primary")return {contradiction:true,message:s.name+" no sabe qué contestar. Declaró: «"+s.alibi+"» Esta prueba dice otra cosa. Su versión no se sostiene, aunque conviene confirmarlo con una segunda fuente."};
      if(meta.type==="corroboration")return {message:"Esta prueba encaja con lo que ya sabéis. "+s.name+" no puede explicar qué hacía junto a "+methods[solution.method].door+" a esa hora."};
      if(meta.type==="liar-lie")return {contradiction:true,message:"«Está bien, no estaba donde dije», admite "+s.name+". «"+P[sid].excuse+". Pero a las "+T+" estaba "+places[solution.liarTrue].say+"». Buscad algo que lo confirme."};
      if(meta.type==="liar-alibi"||meta.type==="confirm")return {message:"«Ahí lo tienen», dice "+s.name+". La prueba confirma dónde estaba a las "+T+"."};
      if(meta.type==="motive")return {motive:true,message:"«"+motiveAdmissions[sid===solution.suspect?solution.motive:solution.herringMotive]+"» La prueba da a "+s.name+" un motivo, pero un motivo solo no demuestra quién lo hizo."};
    }
    return {message:"«¿Y qué tiene que ver eso conmigo?», responde "+s.name+". La prueba ayuda a reconstruir la noche, pero no dice nada sobre esta persona."};
  }

  const KEYS=["suspect","motive","method","evidence","corroboration"];
  function recordHypothesis(a){
    if(!KEYS.every(k=>a[k]))return {saved:false,message:"Completad los cinco apartados para registrar una hipótesis provisional."};
    state.provisional={answers:a,updatedAt:Date.now()};save();
    return {saved:true,message:"Hipótesis provisional guardada en el expediente. No se ha evaluado ni penalizado. Podéis revisarla cuando encontréis nuevas pruebas."};
  }
  function evaluate(a){
    if(!KEYS.every(k=>a[k]))return {complete:false,correct:false,penalty:state.penaltyPoints,message:"Completad los cinco apartados antes de presentar una acusación formal."};
    if(state.solved)return {complete:true,correct:true,penalty:state.penaltyPoints,finalScore:state.finalScore,message:"Este expediente ya está cerrado. La puntuación final permanece registrada."};
    const clueIds=window.GameInvestigation.getClues().map(c=>c.id).sort();
    if(Array.isArray(state.lastAccusationClues)&&!clueIds.some(id=>!state.lastAccusationClues.includes(id)))
      return {complete:true,correct:false,blocked:true,penalty:state.penaltyPoints,message:"La acusación anterior no ha quedado demostrada. Antes de volver a presentarla, debéis descubrir al menos una prueba nueva."};
    state.formalAttempts=(Number(state.formalAttempts)||0)+1;
    state.lastAccusationClues=clueIds;
    const correct=KEYS.every(k=>a[k]===solution[k])&&known(solution.motiveClue);
    if(!correct){
      state.penaltyPoints=(Number(state.penaltyPoints)||0)+150;save();
      return {complete:true,correct:false,penalty:state.penaltyPoints,attempts:state.formalAttempts,message:"La acusación formal no ha quedado demostrada. No se revelará qué parte de la teoría es incorrecta. Se aplican 150 puntos de penalización. Revisad el expediente, contrastad testimonios y reunid nuevas pruebas antes de rectificar."};
    }
    const progress=window.GameInvestigation.getProgress();
    const investigationPoints=Math.round(400*(progress.totalRooms?progress.roomsExamined/progress.totalRooms:0));
    state.solved=true;
    state.finalScore=Math.max(0,investigationPoints+400+200-state.penaltyPoints);
    save();
    return {complete:true,correct:true,penalty:state.penaltyPoints,finalScore:state.finalScore,attempts:state.formalAttempts,message:"Acusación demostrada. Las dos pruebas, el móvil y la salida encajan. El expediente queda cerrado."};
  }

  // Texto de la reconstrucción final.
  function summary(){
    const c=solution,p=P[c.suspect];
    return [
      p.name+" aseguró: «"+c.statements[c.suspect]+"» Era mentira. "+c.primaryText,
      c.corroborationText+" A las "+T+" el propietario desapareció y salió de la casa "+methods[c.method].label.toLowerCase().replace(/^por /,"por ")+".",
      "El móvil: "+c.motiveLabel.toLowerCase()+". "+c.motiveText,
      P[c.liar].name+" también mintió, pero por otra razón: a la hora clave estaba "+places[c.liarTrue].say+"."
    ];
  }

  window.GameSuspects={suspects,getState:()=>state,getSolution:()=>solution,ask,present,evaluate,recordHypothesis,summary,isClueKnown:known,
    reset(){state={asked:{},presented:[],solved:false,formalAttempts:0,penaltyPoints:0,lastAccusationClues:null,provisional:null,finalScore:0};save();}};
})();
