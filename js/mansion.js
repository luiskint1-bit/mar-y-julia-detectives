(() => {
  "use strict";
  /*
    GENERADOR DE CASOS

    Cada caso sale de un código (p. ej. "K7Q2M"). El mismo código genera siempre
    el mismo caso, así que el enlace ?caso=K7Q2M reproduce la partida en cualquier móvil.

    Cómo se monta un caso:
    - Una hora clave (cuando desaparece el propietario) y una salida usada.
    - Cada sospechoso declara dónde estaba. El culpable miente; otro sospechoso
      también miente, pero por un motivo menor, y una segunda prueba lo exculpa.
    - El resto tiene una prueba que confirma su coartada.
    - Dos personas tienen móvil (el culpable y otra), para que el móvil no baste.
    - Al final se comprueba que solo una persona queda sin coartada a la hora clave
      y con una mentira demostrada. Si no, se genera otro caso con el mismo código.
  */

  const rooms = [
    {id:"dining",image:"images/comedor.png",name:"Comedor",description:"La cena quedó interrumpida. La disposición de la mesa permite contrastar los horarios que declaran los presentes.",clues:[]},
    {id:"kitchen",image:"images/cocina.png",name:"Cocina",description:"La zona de servicio conserva rastros de la última ronda de bebidas y de las tareas del personal.",clues:[]},
    {id:"library",image:"images/biblioteca.png",name:"Biblioteca",description:"Los documentos familiares y privados permiten investigar el móvil sin confundirlo con una prueba de autoría.",clues:[]},
    {id:"living",image:"images/salon.png",name:"Salón",description:"La posición de los asientos y la iluminación permiten comprobar quién podía ver u oír lo ocurrido.",clues:[]},
    {id:"games",image:"images/sala-juegos.png",name:"Sala de juegos",description:"Los objetos de la partida y las señales de humedad permiten contrastar las coartadas de esta zona.",clues:[]},
    {id:"guest",image:"images/dormitorio-invitados.png",name:"Dormitorio de invitados",description:"Equipaje y efectos personales pueden confirmar o desmentir dónde estaba cada cual.",clues:[]},
    {id:"study",image:"images/despacho.png",name:"Despacho",description:"La agenda, los registros y los papeles privados permiten reconstruir los minutos anteriores a la desaparición.",clues:[]},
    {id:"entrance",image:"images/entrada-mansion.png",name:"Entrada",description:"El vestíbulo conecta la casa con el exterior. Aquí está el sistema que registra las puertas.",clues:[]}
  ];

  const motives = {
    robo:{label:"Ocultar un robo o una irregularidad económica"},
    herencia:{label:"Obtener una herencia"},
    venganza:{label:"Venganza personal"},
    despido:{label:"Evitar un despido"}
  };

  const methods = {
    lateral:{label:"Por la puerta lateral del vestíbulo",door:"la puerta lateral",room:"entrance",zone:"el vestíbulo",
      trace:"Junto a la puerta lateral hay barro fresco y pisadas de dos personas que van hacia fuera.",
      locked:"El cerrojo de la puerta lateral sigue echado por dentro. Esta noche nadie ha salido por ahí."},
    servicio:{label:"Por la puerta de servicio de la cocina",door:"la puerta de servicio",room:"kitchen",zone:"la cocina",
      trace:"La puerta de servicio de la cocina tiene el cerrojo descorrido y el felpudo está empapado, con pisadas que van hacia fuera.",
      locked:"La puerta de servicio de la cocina está cerrada con llave por dentro y el felpudo está seco."},
    jardin:{label:"Por la cristalera del salón que da al jardín",door:"la cristalera del jardín",room:"living",zone:"el salón",
      trace:"La cristalera del salón que da al jardín está entornada. En la alfombra hay pisadas de barro que salen hacia el jardín.",
      locked:"La cristalera del salón tiene el pestillo puesto y la alfombra está limpia. Por ahí no salió nadie."},
    garaje:{label:"Por la escalera de la sala de juegos que baja al garaje",door:"la puerta del garaje",room:"games",zone:"la escalera del garaje",
      trace:"La puerta de la sala de juegos que baja al garaje está abierta. Abajo falta el coche pequeño del propietario y sus llaves no están en el gancho.",
      locked:"La puerta que baja al garaje está cerrada y las llaves del coche siguen en su gancho."}
  };

  // Datos fijos de cada sospechoso. La ficha pública solo muestra relation y motive,
  // que son neutros: no dicen si esa persona es culpable en este caso.
  const people = {
    secretary:{name:"Álvaro Montes",first:"Álvaro",role:"Secretario personal",initials:"AM",
      relation:"Gestionaba la agenda, la correspondencia y los documentos privados.",
      motive:"Manejaba el dinero y los papeles del propietario.",
      motives:["robo","despido","venganza"],cred:"la llave maestra que custodia Álvaro Montes",
      object:"una pluma estilográfica con las iniciales Á. M. grabadas",
      excuse:"Estaba preparando una entrevista para otro trabajo y no quería que se supiera en la casa"},
    niece:{name:"Clara Valdés",first:"Clara",role:"Sobrina y heredera",initials:"CV",
      relation:"Es de la familia y pasa temporadas en la mansión.",
      motive:"Es de la familia y figura en el testamento.",
      motives:["herencia","venganza"],cred:"la llave de familia de Clara Valdés",
      object:"un pendiente de plata con las iniciales C. V.",
      excuse:"Estaba hablando con alguien que a mi tío no le gusta nada, y no quería líos"},
    administrator:{name:"Mateo Roldán",first:"Mateo",role:"Administrador de la mansión",initials:"MR",
      relation:"Coordina al personal y conoce todos los accesos de la casa.",
      motive:"Su puesto depende de que el propietario esté contento con su trabajo.",
      motives:["despido","robo"],cred:"el código personal de Mateo Roldán",
      object:"un llavero de servicio con la etiqueta «M. Roldán»",
      excuse:"Me salté la revisión de la caldera y no quería que se notara"},
    cook:{name:"Elena Cruz",first:"Elena",role:"Cocinera",initials:"EC",
      relation:"Preparó la cena y sirvió al propietario.",
      motive:"Discutía a menudo con el propietario por su trabajo.",
      motives:["despido","venganza"],cred:"la llave de servicio de Elena Cruz",
      object:"un delantal con el nombre de Elena Cruz bordado",
      excuse:"Salí de la cocina para llamar a mi hermana, que está enferma, y no quería que pensaran que dejé el servicio solo"},
    partner:{name:"Bruno Salvat",first:"Bruno",role:"Socio del propietario",initials:"BS",
      relation:"Comparte negocios con el propietario y tiene acceso de socio a la casa.",
      motive:"Comparte negocios y dinero con el propietario.",
      motives:["robo","venganza"],cred:"la tarjeta de socio de Bruno Salvat",
      object:"un mechero con el logotipo de la empresa de Bruno Salvat",
      excuse:"Estaba hablando de negocios con la competencia, y eso al propietario no le iba a gustar"}
  };
  const peopleIds = Object.keys(people);

  // Lugares donde alguien puede decir que estaba.
  const places = {
    kitchen:{room:"kitchen",say:"en la cocina"},
    living:{room:"living",say:"en el salón"},
    games:{room:"games",say:"en la sala de juegos"},
    library:{room:"library",say:"en la biblioteca"},
    guest:{room:"guest",say:"en el dormitorio de invitados"},
    study:{room:"study",say:"en el despacho"},
    dining:{room:"dining",say:"en el comedor"},
    away:{room:null,say:"fuera de la mansión"}
  };

  // Fuentes que sitúan a una persona en un sitio. "point" = a una hora; "window" = durante un intervalo.
  const sources = {
    kitchenSheet:{room:"kitchen",kind:"point",text:(p,t)=>`La hoja de servicio de la cocina anota que ${p.name} pidió allí una infusión a las ${t}.`},
    studyAgenda:{room:"study",kind:"point",text:(p,t)=>`En la agenda del despacho, el propietario apuntó «${t}: viene ${p.first} a firmar». Al lado está la firma de ${p.name}.`},
    diningList:{room:"dining",kind:"point",text:(p,t)=>`En la lista de la cena consta que ${p.name} pidió un café en el comedor a las ${t}.`},
    libraryPrinter:{room:"library",kind:"point",text:(p,t)=>`La impresora de la biblioteca registra un documento enviado por ${p.name} a las ${t}. La hoja ya no está en la bandeja: alguien pasó a recogerla en persona.`},
    guestLaundry:{room:"guest",kind:"point",text:(p,t)=>`En el dormitorio de invitados hay una bolsa de lavandería con una nota de ${p.name}: «Dejada a las ${t}».`},
    livingPhone:{room:"living",kind:"window",text:(p,a,b)=>`El registro del teléfono fijo del salón muestra una llamada de ${p.name} desde las ${a} hasta las ${b}.`},
    guestTablet:{room:"guest",kind:"window",text:(p,a,b)=>`La tableta del dormitorio de invitados guarda una videollamada de ${p.name} entre las ${a} y las ${b}. Al fondo se ve el papel pintado de la habitación.`},
    gamesOnline:{room:"games",kind:"window",text:(p,a,b)=>`El ordenador de la sala de juegos tiene una partida de ajedrez en línea con la cuenta de ${p.name}, jugada entre las ${a} y las ${b} sin pausas.`},
    libraryComputer:{room:"library",kind:"window",text:(p,a,b)=>`El ordenador de la biblioteca muestra que ${p.name} estuvo escribiendo en su sesión entre las ${a} y las ${b}, sin parar más de un minuto.`},
    kitchenTimer:{room:"kitchen",kind:"window",text:(p,a,b)=>`El horno de la cocina tiene programado un pastel por ${p.name}: lo metió a las ${a} y lo sacó a las ${b}, y hubo que vigilarlo todo el rato.`},
    diningSilver:{room:"dining",kind:"window",text:(p,a,b)=>`La hoja de la cubertería del comedor indica que ${p.name} estuvo contando la plata de las ${a} a las ${b}; cada bandeja lleva su firma y la hora.`},
    studyScanner:{room:"study",kind:"window",text:(p,a,b)=>`El escáner del despacho registra documentos escaneados por ${p.name} uno tras otro, desde las ${a} hasta las ${b}.`}
  };

  const motiveClues = {
    robo:{room:"study",text:(p,x)=>`La contabilidad del despacho tiene una transferencia de ${x.amount} euros autorizada por ${p.name}. El propietario la rodeó en rojo y escribió al lado: «Hablar con ${p.first} mañana».`},
    herencia:{room:"library",text:p=>`En la biblioteca hay un borrador de testamento fechado hoy. El nuevo reparto deja fuera a ${p.name}, que en el anterior se lo quedaba casi todo.`},
    venganza:{room:"living",text:p=>`Entre los papeles del salón hay una carta de ${p.name} escrita esta semana al propietario. Termina así: «Me las vas a pagar».`},
    despido:{room:"dining",text:p=>`En el aparador del comedor hay una carta de despido para ${p.name}, firmada por el propietario esta tarde y aún sin entregar.`}
  };

  const fillers = {
    dining:"Los platos de la cena siguen en la mesa. No hay nada más fuera de lugar en el comedor.",
    kitchen:"La cocina está recogida a medias. No hay nada que llame la atención.",
    library:"Los estantes están en orden y no falta ningún libro. Aquí no hay nada más.",
    living:"Los cojines del sofá están colocados y la chimenea casi apagada. Nada más que anotar.",
    games:"Las piezas de los juegos están en sus cajas. La sala no aporta nada más.",
    guest:"La cama está hecha y el armario cerrado. No hay nada más en la habitación.",
    study:"Los cajones del despacho están cerrados con llave y sin forzar. Nada más.",
    entrance:"Los paraguas están en su sitio y el perchero lleno. Nada más en el vestíbulo."
  };

  // --- Utilidades ---
  function hashSeed(str){let h=1779033703^str.length;for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19;}return ()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return (h^=h>>>16)>>>0;};}
  function rngFrom(code){const seedFn=hashSeed(String(code));let a=seedFn();return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
  const fmt=m=>Math.floor(m/60)+":"+String(m%60).padStart(2,"0");
  const CODE_CHARS="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function randomCode(){let c="";for(let i=0;i<5;i++)c+=CODE_CHARS[Math.floor(Math.random()*CODE_CHARS.length)];return c;}
  function normalizeCode(c){c=String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"");return c.length>=3&&c.length<=12?c:null;}

  function generate(code){
    const rnd=rngFrom(code);
    const pick=arr=>arr[Math.floor(rnd()*arr.length)];
    const int=(a,b)=>a+Math.floor(rnd()*(b-a+1));
    const shuffle=arr=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
    for(let attempt=0;attempt<200;attempt++){
      const c=tryBuild();
      if(c&&validate(c))return c;
    }
    throw new Error("No se pudo generar el caso "+code);

    function tryBuild(){
      const T=21*60+int(5,40);
      const culprit=pick(peopleIds);
      const others=shuffle(peopleIds.filter(id=>id!==culprit));
      const liar=others[0];                  // miente, pero queda exculpado
      const motiveHerring=pick(others);      // tiene móvil, pero es inocente
      const motive=pick(people[culprit].motives);
      const herringOptions=people[motiveHerring].motives.filter(m=>m!==motive);
      const herringMotive=pick(herringOptions.length?herringOptions:people[motiveHerring].motives);
      const method=pick(Object.keys(methods));
      const used=new Set();
      const clues=[];   // {room,text,type,person}
      const facts=[];   // {person,room,from,to}  room null = fuera de la casa
      const alibis={};
      const placeIds=shuffle(Object.keys(places));
      peopleIds.forEach((id,i)=>{alibis[id]=placeIds[i];});
      const alibiFrom=T-int(26,32), alibiTo=T+int(12,25);
      const freeSource=(kind,roomFilter)=>{const opts=Object.keys(sources).filter(k=>!used.has(k)&&sources[k].kind===kind&&roomFilter(sources[k].room));if(!opts.length)return null;const k=pick(opts);used.add(k);return k;};

      // 1. Culpable: una prueba le sitúa en otro sitio poco antes de la hora clave.
      const pC=places[alibis[culprit]];
      const primSrc=freeSource("point",r=>r!==pC.room);
      if(!primSrc)return null;
      const tPrim=T-int(6,14);
      clues.push({room:sources[primSrc].room,text:sources[primSrc].text(people[culprit],fmt(tPrim)),type:"primary",person:culprit});
      facts.push({person:culprit,room:sources[primSrc].room,from:tPrim,to:tPrim});
      // 2. Segunda fuente: le relaciona con la salida usada.
      const m=methods[method];
      let corrType=rnd()<0.5?"door":"object";
      const corrRoomFor=t=>t==="door"?"entrance":m.room;
      if(corrRoomFor(corrType)===sources[primSrc].room)corrType=corrType==="door"?"object":"door";
      if(corrRoomFor(corrType)===sources[primSrc].room)return null;
      const tCorr=T+int(1,4);
      const corrText=corrType==="door"
        ? `El sistema de accesos del vestíbulo registra que ${people[culprit].cred} abrió ${m.door} a las ${fmt(tCorr)}.`
        : `Junto a ${m.door} hay ${people[culprit].object}. Está húmedo de lluvia, así que llegó ahí después de que empezara la tormenta.`;
      clues.push({room:corrRoomFor(corrType),text:corrText,type:"corroboration",person:culprit});
      facts.push({person:culprit,room:"exit",from:tCorr,to:tCorr});

      // 3. El que miente sin ser culpable: una prueba le pilla y otra le exculpa.
      const pY=places[alibis[liar]];
      const lieSrc=freeSource("point",r=>r!==pY.room);
      const excSrc=freeSource("window",r=>r!==pY.room);
      if(!lieSrc||!excSrc)return null;
      const tLie=T-int(15,22), eFrom=T-int(6,12), eTo=T+int(8,16);
      clues.push({room:sources[lieSrc].room,text:sources[lieSrc].text(people[liar],fmt(tLie)),type:"liar-lie",person:liar});
      clues.push({room:sources[excSrc].room,text:sources[excSrc].text(people[liar],fmt(eFrom),fmt(eTo)),type:"liar-alibi",person:liar});
      facts.push({person:liar,room:sources[lieSrc].room,from:tLie,to:tLie},{person:liar,room:sources[excSrc].room,from:eFrom,to:eTo});
      const liarTrue=Object.keys(places).find(k=>places[k].room===sources[excSrc].room);

      // 4. El resto: una prueba confirma su coartada.
      for(const z of others.slice(1)){
        const pz=places[alibis[z]];
        if(!pz.room){
          const tOut=21*60-int(10,25);
          clues.push({room:"entrance",text:`El sistema de accesos del vestíbulo registra que ${people[z].cred} se usó para salir por la puerta principal a las ${fmt(tOut)}. No se volvió a usar en toda la noche.`,type:"confirm",person:z});
          facts.push({person:z,room:null,from:tOut,to:24*60});
          continue;
        }
        let src=freeSource("window",r=>r===pz.room), from, to;
        if(src){from=T-int(8,15);to=T+int(6,14);clues.push({room:pz.room,text:sources[src].text(people[z],fmt(from),fmt(to)),type:"confirm",person:z});}
        else{src=freeSource("point",r=>r===pz.room);if(!src)return null;from=to=T+int(-1,1);clues.push({room:pz.room,text:sources[src].text(people[z],fmt(from)),type:"confirm",person:z});}
        facts.push({person:z,room:pz.room,from,to});
      }

      // 5. Móviles: el del culpable y otro de un inocente.
      const amount=(int(12,48)*1000).toLocaleString("es-ES");
      clues.push({room:motiveClues[motive].room,text:motiveClues[motive].text(people[culprit],{amount}),type:"motive",person:culprit});
      if(motiveHerring!==culprit)clues.push({room:motiveClues[herringMotive].room,text:motiveClues[herringMotive].text(people[motiveHerring],{amount:(int(5,11)*1000).toLocaleString("es-ES")}),type:"motive",person:motiveHerring});

      // 6. Hora clave, rastro de la salida y una salida descartada.
      clues.push({room:"dining",text:`El móvil del propietario estaba en el suelo del comedor. Su última llamada se cortó de golpe a las ${fmt(T)} y nadie volvió a verle después.`,type:"anchor"});
      clues.push({room:m.room,text:m.trace,type:"trace"});
      const otherExit=pick(Object.keys(methods).filter(k=>k!==method));
      clues.push({room:methods[otherExit].room,text:methods[otherExit].locked,type:"locked"});

      // 7. Reparto por estancias, en orden aleatorio, con relleno donde no haya nada.
      const byRoom={};
      rooms.forEach(r=>{byRoom[r.id]=[];});
      shuffle(clues).forEach(cl=>byRoom[cl.room].push(cl));
      rooms.forEach(r=>{if(!byRoom[r.id].length)byRoom[r.id].push({room:r.id,text:fillers[r.id],type:"filler"});});
      const meta={};let primaryId,corrId,motiveId;
      Object.entries(byRoom).forEach(([rid,list])=>list.forEach((cl,i)=>{const id=rid+"-"+i;meta[id]={type:cl.type,person:cl.person||null};if(cl.type==="primary")primaryId=id;if(cl.type==="corroboration")corrId=id;if(cl.type==="motive"&&cl.person===culprit)motiveId=id;}));

      // Testigo: un inocente con coartada confirmada oyó algo por la zona de la salida.
      const witness=pick(others.slice(1));
      const statements={};
      peopleIds.forEach(id=>{
        const pl=places[alibis[id]];
        statements[id]=pl.room?`Estuve ${pl.say} desde las ${fmt(alibiFrom)} hasta pasadas las ${fmt(alibiTo)}.`:`Ya me había ido. Salí de la mansión antes de las nueve y no volví.`;
      });
      return {
        id:code,code,time:T,timeText:fmt(T),suspect:culprit,motive,method,evidence:primaryId,corroboration:corrId,motiveClue:motiveId,
        liar,liarTrue,motiveHerring,herringMotive,witness,alibis,statements,facts,
        byRoom:Object.fromEntries(Object.entries(byRoom).map(([k,v])=>[k,v.map(x=>x.text)])),meta,
        motiveLabel:motives[motive].label,methodLabel:methods[method].label,
        primaryText:clues.find(x=>x.type==="primary").text,corroborationText:corrText,
        motiveText:clues.find(x=>x.type==="motive"&&x.person===culprit).text
      };
    }
  }

  // Comprueba que la lógica tiene una sola salida: solo el culpable queda
  // sin coartada a la hora clave y con una mentira demostrada.
  function validate(c){
    const T=c.time;
    const candidates=peopleIds.filter(id=>{
      const f=c.facts.filter(x=>x.person===id);
      const covered=f.some(x=>x.room!=="exit"&&x.from<=T+1&&x.to>=T-1&&x.from!==x.to)||f.some(x=>x.room!=="exit"&&x.from===x.to&&Math.abs(x.from-T)<=1)||f.some(x=>x.room===null&&x.from<T);
      const alibiRoom=places[c.alibis[id]].room;
      const lied=f.some(x=>x.room!==alibiRoom&&x.room!==null);
      return lied&&!covered;
    });
    return candidates.length===1&&candidates[0]===c.suspect&&c.evidence&&c.corroboration&&c.motiveClue&&c.evidence.split("-")[0]!==c.corroboration.split("-")[0];
  }

  // --- Caso activo ---
  let code=null;
  try{code=normalizeCode(new URLSearchParams(window.location.search).get("caso"));}catch(e){}
  if(!code){try{code=normalizeCode(localStorage.getItem("lhd_case_code_v4"));}catch(e){}}
  if(!code)code=randomCode();
  let activeCase;
  try{activeCase=generate(code);}catch(e){code=randomCode();activeCase=generate(code);}
  try{localStorage.setItem("lhd_case_code_v4",code);}catch(e){}
  try{const url=new URL(window.location.href);if(url.searchParams.get("caso")!==code){url.searchParams.set("caso",code);history.replaceState(null,"",url);}}catch(e){}

  rooms.forEach(room=>{room.clues=(activeCase.byRoom[room.id]||[fillers[room.id]]).map(String);});

  window.GameCase={
    get current(){return activeCase;},
    motives,methods,people,places,generate,validate,
    newCase(){
      let next=randomCode();
      while(next===code)next=randomCode();
      try{localStorage.setItem("lhd_case_code_v4",next);sessionStorage.setItem("lhd_start_at_case_intro_v1","1");}catch(e){}
      const url=new URL(window.location.href);url.searchParams.set("caso",next);
      window.location.href=url.toString();
    }
  };
  window.GameMansion={rooms,getRoom(roomId){return rooms.find(room=>room.id===roomId)||null;}};
})();
