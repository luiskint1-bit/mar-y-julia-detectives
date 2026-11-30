window.GameStory = {
  title: "La mansión del misterio",
  caseNumber: "EXPEDIENTE DE LA MANSIÓN",
  introduction: [
    {
      title: "LUNA NEGRA STUDIOS",
      text: "PRESENTA",
      image: "images/luna-negra-studios.png",
      alt: "Luna Negra Studios ante la mansión bajo la luna llena",
      button: "COMENZAR"
    },
    {
      title: "MAR Y JULIA, DETECTIVES",
      text: "Una madre, una hija y Yuri, su perro. Un misterio espera ser descubierto.",
      image: "images/brothers-poster.png",
      alt: "Mar y Julia, madre e hija detectives, con Yuri, su perro, frente a la mansión",
      button: "CONTINUAR"
    },
    {
      title: "UNA MANSIÓN. UN MISTERIO. MADRE E HIJA.",
      text: "En lo alto de la colina, la antigua mansión guarda secretos desde hace más de un siglo. Cuando Mar y Julia descubren un extraño mensaje, comienza una aventura llena de enigmas, pistas ocultas y habitaciones misteriosas. ¿Qué ocurrió realmente en la mansión? Solo la curiosidad, la observación y el trabajo en equipo les llevará a descubrirlo.",
      image: "images/mansion-misterio.png?v=20261012",
      alt: "La mansión del misterio, escenario de la aventura de Mar y Julia",
      button: "INICIAR INVESTIGACIÓN"
    }
  ],
  caseIntroduction: [
    { title: "La llamada", text: "La noche parecía tranquila hasta que una llamada urgente interrumpió la rutina de Mar y Julia. Al otro lado, una voz nerviosa apenas consiguió explicar lo ocurrido en la vieja mansión." },
    { title: "Un encargo extraño", text: "El propietario ha desaparecido y las explicaciones no encajan. Antes de marcharse, dejó señales de que temía a alguien cercano. Mar y Julia aceptan investigar." },
    { title: "El misterio", text: "No hay una respuesta evidente. La cena quedó a medias, algunos objetos están fuera de lugar y varias habitaciones parecen haber sido alteradas. Cada detalle puede ser importante." },
    { title: "Llegada a la mansión", text: "La lluvia arrecia cuando Mar y Julia cruzan la entrada. Es hora de explorar con calma: tocad una estancia del plano para desplazaros hasta ella y decidir cuándo investigar." }
  ],
  getIntroduction(caseData) {
    const scenes = this.introduction.map(scene => ({...scene}));
    const narrative = this.getCaseIntroduction(caseData);
    scenes[2].title = narrative[0].title;
    scenes[2].text = narrative[0].text;
    return scenes;
  },
  getCaseIntroduction(caseData) {
    // El relato no menciona el móvil, la salida ni a nadie en concreto: solo la hora clave.
    const id = String(caseData?.id || "caso");
    let seed = 0;
    for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) >>> 0;
    const T = caseData?.timeText || "21:20";
    const variants = [
      [
        ["La llamada cortada", "A las " + T + ", el propietario de la mansión estaba hablando por teléfono cuando la llamada se cortó de golpe. Nadie ha vuelto a verle desde entonces."],
        ["Cinco personas en la casa", "Esa noche había cinco personas con él. Todas aseguran que estaban en otra parte cuando ocurrió, y todas tienen algo que callar."],
        ["Mentir no es lo mismo que ser culpable", "Alguien miente para ocultar lo que hizo. Pero puede que no sea la única persona que miente. Habrá que averiguar por qué miente cada cual."],
        ["Entrad en la mansión", "La lluvia no ha parado en toda la noche. Explorad las estancias, anotad las pruebas y comparad cada versión antes de acusar a nadie."]
      ],
      [
        ["Una silla vacía", "La cena terminó antes de tiempo. Poco después, a las " + T + ", el propietario desapareció sin coger el abrigo ni el paraguas, en plena tormenta."],
        ["Nadie vio nada", "Los cinco invitados y empleados dicen lo mismo: no estaban cerca. Las horas que da cada uno no terminan de encajar."],
        ["Las cosas recuerdan", "Los registros, las notas y los objetos de la casa guardan lo que pasó. Una prueba sola puede engañar; dos pruebas de fuentes distintas, mucho menos."],
        ["Empezad por el plano", "Tocad una estancia del plano para entrar, investigadla y guardad cada hallazgo en el expediente."]
      ],
      [
        ["El aviso", "Pasadas las diez, alguien de la casa os llama nervioso: el propietario no aparece. Lo último que se sabe de él es de las " + T + "."],
        ["Una casa con muchas puertas", "La mansión tiene más de una salida y esa noche llovía a mares. Quien salió por alguna de ellas tuvo que dejar rastro."],
        ["Coartadas", "Cada sospechoso os dirá dónde estaba a las " + T + ". Algunas versiones son ciertas. Otras se caen en cuanto se contrastan con una prueba."],
        ["La investigación comienza", "Explorad la mansión, interrogad a los sospechosos y no acuséis hasta tenerlo claro: una acusación equivocada se paga."]
      ],
      [
        ["Un móvil en el suelo", "El teléfono del propietario apareció en el suelo del comedor. Su última llamada se cortó a las " + T + ". De él, ni rastro."],
        ["Todos tenían algo", "Dinero, herencias, rencores, despidos. En esta casa casi todo el mundo tenía alguna cuenta pendiente con el propietario."],
        ["Un motivo no basta", "Tener un motivo no convierte a nadie en culpable. Lo que importa es quién no pudo estar donde dijo a las " + T + "."],
        ["Adelante, detectives", "La tormenta sigue cuando cruzáis la puerta. Investigad cada estancia y reconstruid la noche paso a paso."]
      ]
    ];
    return variants[seed % variants.length].map(([title, text]) => ({title, text}));
  },
  mansionDescription: "Tocad o haced clic directamente en una habitación del plano para desplazaros hasta ella."
};
