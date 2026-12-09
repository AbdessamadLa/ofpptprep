import fs from 'fs';
const bank = JSON.parse(fs.readFileSync('public/data/questions.json','utf8'));
const Q = (o) => ({difficulty:'expert', status:'validated', ...o});
const more = [
  Q({id:'V01-META-AFF',themeIds:['theme-01'],type:'affirmations',question:"À propos de la métacognition appliquée au geste professionnel, examinez les affirmations suivantes :",
    affirmations:[{label:'I',text:"La métacognition comprend des connaissances métacognitives (sur soi, la tâche, les stratégies) et des expériences de régulation (planification, contrôle, ajustement)."},{label:'II',text:"Un apprenant qui réussit un geste en routine mobilise nécessairement une régulation métacognitive explicite et consciente."},{label:'III',text:"La verbalisation a posteriori du geste peut aider à transformer une expérience en savoir d'action transférable."},{label:'IV',text:"Demander à un stagiaire d'anticiper les risques d'erreur avant l'exécution relève d'une stratégie métacognitive de planification."}],
    options:[{id:'A',text:'I, III et IV seulement'},{id:'B',text:'I et II seulement'},{id:'C',text:'II, III et IV seulement'},{id:'D',text:'Toutes les affirmations sont correctes'}],
    correctAnswers:['A'],optionExplanations:{
      A:"Correct. I, III et IV sont exactes. II est fausse car une réussite routinière peut être largement automatisée sans régulation métacognitive explicite.",
      B:"Incorrect. II est erronée et cette option omet III et IV qui sont justes.",
      C:"Incorrect. Elle inclut II, qui confond automatisation et régulation métacognitive consciente.",
      D:"Incorrect. L'affirmation II rend l'ensemble faux."
    },explanation:"Selon Flavell, la métacognition articule connaissances sur ses propres cognitions et régulation des activités cognitives. L'automatisation peut produire une performance efficace sans explicitation ; l'enjeu pédagogique est de rendre les stratégies mobilisables et transférables.",trap:"Confondre performance automatisée et métacognition explicite.",source:"Thème 1 — Flavell ; métacognition et geste professionnel."}),

  Q({id:'V01-META-MULTI',themeIds:['theme-01'],type:'multiple',question:"Un formateur veut développer la régulation métacognitive pendant une activité de dépannage électrique. Quelles consignes sont pertinentes ?",
    options:[{id:'A',text:"Avant de commencer, demande-lui quels contrôles il prévoit et sur quels indices il s'appuiera."},{id:'B',text:"Pendant l'activité, invite-le à signaler le moment où il doute et ce qu'il fait de ce doute."},{id:'C',text:"Interdis toute pause de réflexion pour ne pas casser le rythme de production."},{id:'D',text:"Après l'activité, fais-lui comparer la procédure prévue, la procédure réelle et les raisons des écarts."},{id:'E',text:"Corrige chaque micro-erreur à sa place sans lui laisser formuler d'hypothèse."}],
    correctAnswers:['A','B','D'],optionExplanations:{
      A:"Correct. Il s'agit d'une planification métacognitive : anticiper la démarche et les critères de contrôle.",
      B:"Correct. La surveillance en cours d'action (monitoring) est centrale dans la régulation.",
      C:"Incorrect. Empêcher la réflexion bloque la prise de conscience et la régulation.",
      D:"Correct. Le retour réflexif permet l'évaluation de la stratégie et l'ajustement.",
      E:"Incorrect. La substitution permanente empêche l'apprenant de réguler sa propre action."
    },explanation:"La régulation métacognitive se travaille avant (planifier), pendant (surveiller) et après (évaluer/ajuster). Le formateur étaye sans confisquer l'activité cognitive de l'apprenant.",trap:"Croire qu'aider signifie faire à la place ; un étayage excessif réduit l'apprentissage autorégulé.",source:"Thème 1 — régulation métacognitive en situation professionnelle."}),

  Q({id:'V01-META-TF',themeIds:['theme-01'],type:'truefalse',question:"Affirmation : En formation professionnelle, la métacognition ne concerne que les savoirs théoriques et n'a pas d'utilité pour l'apprentissage d'un geste technique.",
    options:[{id:'A',text:'Vrai'},{id:'B',text:'Faux'}],correctAnswers:['B'],optionExplanations:{
      A:"Incorrect. Le geste professionnel mobilise des décisions, anticipations, contrôles et ajustements qui relèvent aussi de la métacognition.",
      B:"Correct. La métacognition s'applique au geste technique : planifier, surveiller l'exécution, détecter une erreur et ajuster sont des composantes clés de l'expertise."
    },explanation:"Le geste professionnel n'est pas seulement moteur ; il inclut une activité cognitive de contrôle. La métacognition améliore la qualité, la sécurité et le transfert.",trap:"Réduire le geste professionnel à une simple exécution motrice.",source:"Thème 1 — métacognition et geste professionnel."}),

  Q({id:'V01-META-SINGLE',themeIds:['theme-01'],type:'single',question:"Un apprenant sait réaliser un réglage, mais échoue dès que le matériel change de marque. Quelle lecture métacognitive est la plus pertinente ?",
    options:[{id:'A',text:"Il manque de connaissances conditionnelles : il ne sait pas quand et pourquoi mobiliser la procédure."},{id:'B',text:"Il possède forcément une excellente capacité de transfert puisqu'il sait faire le geste."},{id:'C',text:"Le problème est uniquement motivationnel, sans lien avec la régulation cognitive."},{id:'D',text:"Il faut supprimer toute verbalisation pour favoriser l'automatisme."}],
    correctAnswers:['A'],optionExplanations:{
      A:"Correct. Les connaissances conditionnelles permettent d'identifier les contextes d'application d'une stratégie ; leur faiblesse limite le transfert.",
      B:"Incorrect. Réussir dans un contexte connu ne garantit pas le transfert vers un contexte différent.",
      C:"Incorrect. La difficulté observée renvoie surtout à la mobilisation/adaptation de la stratégie, pas uniquement à la motivation.",
      D:"Incorrect. La verbalisation ciblée peut justement aider à expliciter les conditions d'usage de la procédure."
    },explanation:"Distinguer connaissances déclaratives, procédurales et conditionnelles éclaire les difficultés de transfert. Le travail métacognitif aide à identifier les conditions pertinentes d'application.",trap:"Assimiler maîtrise procédurale locale et compétence transférable.",source:"Thème 1 — connaissances métacognitives et transfert."}),

  Q({id:'V02-ANDRA-AFF',themeIds:['theme-02'],type:'affirmations',question:"Concernant l'apprentissage des adultes en formation professionnelle, examinez les affirmations suivantes :",
    affirmations:[{label:'I',text:"L'adulte apprend mieux lorsqu'il perçoit le sens et l'utilité immédiate de l'apprentissage."},{label:'II',text:"L'expérience antérieure des adultes est toujours un obstacle qu'il faut neutraliser avant d'enseigner."},{label:'III',text:"La résistance à une formation peut provenir d'une menace perçue pour l'identité professionnelle."},{label:'IV',text:"La posture du formateur peut évoluer entre accompagnement, guidage et instruction selon la situation."}],
    options:[{id:'A',text:'I, III et IV seulement'},{id:'B',text:'I et II seulement'},{id:'C',text:'II et III seulement'},{id:'D',text:'I, II et IV seulement'}],
    correctAnswers:['A'],optionExplanations:{
      A:"Correct. I, III et IV sont exactes. II est fausse : l'expérience est une ressource, même si elle peut parfois générer des représentations à faire évoluer.",
      B:"Incorrect. II est fausse et III/IV sont omises.",
      C:"Incorrect. II est fausse et I/IV manquent.",
      D:"Incorrect. Elle inclut II, incompatible avec l'andragogie."
    },explanation:"L'andragogie (Knowles) valorise l'expérience, le sens, l'autonomie et l'orientation vers les problèmes. Chez l'adulte, les enjeux identitaires et professionnels influencent l'engagement.",trap:"Traiter l'expérience adulte uniquement comme un biais négatif.",source:"Thème 2 — Knowles ; posture andragogique."}),

  Q({id:'V02-ANDRA-MULTI',themeIds:['theme-02'],type:'multiple',question:"Face à un groupe d'adultes expérimentés mais réticents à une nouvelle méthode, quelles actions sont adaptées ?",
    options:[{id:'A',text:"Faire expliciter leurs pratiques actuelles et les raisons de leur efficacité."},{id:'B',text:"Relier la nouvelle méthode à un problème concret rencontré sur le terrain."},{id:'C',text:"Disqualifier leur expérience pour imposer rapidement la méthode."},{id:'D',text:"Négocier des objectifs d'apprentissage compréhensibles et utiles."},{id:'E',text:"Ignorer les résistances car un adulte doit obéir à la consigne de formation."}],
    correctAnswers:['A','B','D'],optionExplanations:{
      A:"Correct. Partir des pratiques existantes crée une base de dialogue et de transformation.",
      B:"Correct. Le lien avec un problème réel soutient la motivation d'apprentissage.",
      C:"Incorrect. La disqualification provoque résistance et fermeture.",
      D:"Correct. Clarifier les objectifs renforce l'engagement volontaire.",
      E:"Incorrect. Ignorer les résistances empêche de traiter les freins réels."
    },explanation:"La formation des adultes suppose reconnaissance, sens, utilité et participation. Les résistances sont des signaux à analyser, pas seulement des obstacles à écraser.",trap:"Confondre autorité pédagogique et autoritarisme.",source:"Thème 2 — motivation et freins chez l'adulte."}),

  Q({id:'V02-ANDRA-SINGLE',themeIds:['theme-02'],type:'single',question:"Dans une séance pour salariés, le formateur se limite à lire des diapositives théoriques sans lien avec les situations de travail. Quel principe andragogique est le plus directement négligé ?",
    options:[{id:'A',text:"L'orientation de l'apprentissage vers des problèmes concrets et utiles."},{id:'B',text:"La nécessité d'éliminer toute interaction entre apprenants."},{id:'C',text:"L'obligation d'éviter les objectifs pour préserver la liberté totale."},{id:'D',text:"Le refus de toute évaluation en formation."}],
    correctAnswers:['A'],optionExplanations:{
      A:"Correct. Les adultes s'engagent davantage quand l'apprentissage répond à des problèmes professionnels réels.",
      B:"Incorrect. L'interaction peut être utile ; ce n'est pas un principe à supprimer.",
      C:"Incorrect. Les objectifs clairs soutiennent au contraire l'apprentissage adulte.",
      D:"Incorrect. L'évaluation n'est pas exclue par l'andragogie."
    },explanation:"Knowles souligne l'importance du sens, de l'utilité immédiate et de l'orientation vers la résolution de problèmes. Un cours magistral décontextualisé affaiblit ces leviers.",trap:"Penser qu'un contenu expert suffit à produire l'apprentissage adulte.",source:"Thème 2 — principes andragogiques."}),

  Q({id:'V03-APC-MULTI',themeIds:['theme-03'],type:'multiple',question:"Pour évaluer une compétence en APC, quelles pratiques sont cohérentes ?",
    options:[{id:'A',text:"Proposer une situation complexe et authentique nécessitant la mobilisation de plusieurs ressources."},{id:'B',text:"Utiliser des critères et indicateurs partagés avant l'épreuve."},{id:'C',text:"Se limiter à un QCM de définitions pour conclure sur la compétence globale."},{id:'D',text:"Vérifier la pertinence de la démarche, pas seulement le résultat final."},{id:'E',text:"Considérer qu'une seule ressource maîtrisée suffit à attester la compétence."}],
    correctAnswers:['A','B','D'],optionExplanations:{
      A:"Correct. La compétence se manifeste dans l'action face à une situation.",
      B:"Correct. Les critères rendent l'évaluation transparente et fiable.",
      C:"Incorrect. Un QCM peut vérifier des ressources, pas la mobilisation intégrée en situation.",
      D:"Correct. La démarche et le résultat peuvent être évalués selon la compétence.",
      E:"Incorrect. La compétence suppose une combinaison pertinente de ressources."
    },explanation:"L'évaluation en APC est critériée et contextualisée. Elle observe la mobilisation intégrée des ressources dans une situation significative.",trap:"Confondre évaluation de ressources et évaluation de compétence.",source:"Thème 3 — APC, évaluation critériée."}),

  Q({id:'V03-APC-TF',themeIds:['theme-03'],type:'truefalse',question:"Affirmation : L'alignement constructif de Biggs implique que les activités d'enseignement puissent être déconnectées des critères d'évaluation si les objectifs sont bien rédigés.",
    options:[{id:'A',text:'Vrai'},{id:'B',text:'Faux'}],correctAnswers:['B'],optionExplanations:{
      A:"Incorrect. C'est l'inverse de l'alignement constructif : objectifs, activités et évaluation doivent être cohérents.",
      B:"Correct. Biggs insiste sur la cohérence entre résultats d'apprentissage visés, activités qui les font travailler et tâches d'évaluation qui les mesurent."
    },explanation:"Un défaut d'alignement crée des messages contradictoires : les apprenants travaillent alors pour l'évaluation perçue, non pour la compétence visée.",trap:"Croire qu'une bonne formulation d'objectif suffit sans alignement des activités et de l'évaluation.",source:"Thème 3 — Biggs, alignement constructif."}),

  Q({id:'V03-APC-SINGLE',themeIds:['theme-03'],type:'single',question:"Lequel des couples suivants respecte le mieux la logique de l'APC ?",
    options:[{id:'A',text:"Objectif : connaître la définition de sécurité. Évaluation : reproduction de la définition."},{id:'B',text:"Compétence : diagnostiquer une panne simple. Évaluation : face à une panne simulée, l'apprenant identifie la cause en justifiant ses contrôles."},{id:'C',text:"Compétence : communiquer professionnellement. Évaluation : QCM sur le vocabulaire de la communication."},{id:'D',text:"Objectif : comprendre l'hygiène. Évaluation : présence en cours."}],
    correctAnswers:['B'],optionExplanations:{
      A:"Incorrect. C'est une logique centrée sur une ressource déclarative, pas sur une compétence mobilisée en situation.",
      B:"Correct. La situation d'évaluation exige la mobilisation de connaissances, procédures et raisonnement en contexte.",
      C:"Incorrect. Le QCM ne permet pas d'observer la compétence de communication en action.",
      D:"Incorrect. La présence n'évalue ni compréhension ni compétence."
    },explanation:"En APC, la tâche d'évaluation doit rendre observable la compétence visée. Le choix de la situation et des critères est déterminant.",trap:"Choisir une évaluation facile à corriger mais non alignée avec la compétence.",source:"Thème 3 — alignement pédagogique."})
];
const ids=new Set(bank.map(q=>q.id));
for(const q of more){ if(!ids.has(q.id)){ bank.push(q); ids.add(q.id); } }
fs.writeFileSync('public/data/questions.json', JSON.stringify(bank,null,2),'utf8');
console.log('added', more.length, 'total', bank.length);
