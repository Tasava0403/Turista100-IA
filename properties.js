// ============================================================
// PROPERTIES DATA - Turista Mundial
// ============================================================

// Colores vibrantes por región/temática
const TERCIA_COLORS = {
  1: '#8B5E3C',   // Tercia 1: Prehistoria - marrón tierra fósil
  2: '#CC2936',   // Tercia 2: Asia Comunista - rojo soviético
  3: '#1565C0',   // Tercia 3: América del Norte - azul bandera
  4: '#6A1B9A',   // Tercia 4: Imperios del Siglo XX - púrpura imperial
  5: '#2E7D32',   // Tercia 5: Mesoamérica - verde jade maya
  6: '#BF360C',   // Tercia 6: Edades de la Humanidad - naranja bronce
  7: '#01579B',   // Tercia 7: Sistema Solar - azul cosmos profundo
  8: '#B71C1C',   // Tercia 8: Europa Colonial - rojo sangre real
  9: '#4E342E',   // Tercia 9: Órdenes Históricas - café vikingo
  10: '#1B5E20',  // Tercia 10: Selvas del Mundo - verde selva
  11: '#E65100',  // Tercia 11: Universidades - naranja académico
  12: '#5D4037',  // Tercia 12: Eras del Tiempo - marrón pergamino
  13: '#00695C',  // Tercia 13: Transporte - verde esmeralda
  14: '#283593',  // Tercia 14: Eras Climáticas - azul glaciar
};

// Colores de fondo suaves para casillas (más claros)
const TERCIA_BG_COLORS = {
  1: '#FFF3E0',   // warm cream
  2: '#FFEBEE',   // soft red
  3: '#E3F2FD',   // soft blue
  4: '#F3E5F5',   // soft purple
  5: '#E8F5E9',   // soft green
  6: '#FBE9E7',   // soft orange
  7: '#E1F5FE',   // soft sky
  8: '#FFCDD2',   // soft crimson
  9: '#EFEBE9',   // soft brown
  10: '#F1F8E9',  // soft lime
  11: '#FFF8E1',  // soft amber
  12: '#EFEBE9',  // soft sepia
  13: '#E0F2F1',  // soft teal
  14: '#E8EAF6',  // soft indigo
};

const PROPERTIES = {
  'Triásico':          { price:10000, house:5000,  rent:1500,  rents:[12500,20000,30000,40000,50000],  tercia:1 },
  'Jurásico':          { price:12000, house:6000,  rent:1800,  rents:[15000,24000,36000,48000,60000],  tercia:1 },
  'Cretácico':         { price:14000, house:7000,  rent:2100,  rents:[17500,28000,42000,56000,70000],  tercia:1 },
  'Rusia':             { price:16000, house:8000,  rent:2400,  rents:[20000,32000,48000,64000,80000],  tercia:2 },
  'China':             { price:18000, house:9000,  rent:2700,  rents:[22500,36000,54000,72000,90000],  tercia:2 },
  'NorCorea':          { price:20000, house:10000, rent:3000,  rents:[25000,40000,60000,80000,100000], tercia:2 },
  'EU':                { price:22000, house:11000, rent:3300,  rents:[27500,44000,66000,88000,110000], tercia:3 },
  'Canadá':            { price:24000, house:12000, rent:3600,  rents:[30000,48000,72000,96000,120000], tercia:3 },
  'México':            { price:26000, house:13000, rent:3900,  rents:[32500,52000,78000,104000,130000],tercia:3 },
  'Unión Soviética':   { price:28000, house:14000, rent:4200,  rents:[35000,56000,84000,112000,140000],tercia:4 },
  'Imperio Chino':     { price:30000, house:15000, rent:4500,  rents:[37500,60000,90000,120000,150000],tercia:4 },
  'Alemania Nazi':     { price:32000, house:16000, rent:4800,  rents:[40000,64000,96000,128000,160000],tercia:4 },
  'Imperio Maya':      { price:34000, house:17000, rent:5100,  rents:[42500,68000,102000,136000,170000],tercia:5},
  'Imperio Mexica':    { price:36000, house:18000, rent:5400,  rents:[45000,72000,108000,144000,180000],tercia:5},
  'Imperio Tlaxcalteca':{ price:38000,house:19000, rent:5700,  rents:[47500,76000,114000,152000,190000],tercia:5},
  'Edad de piedra':    { price:40000, house:20000, rent:6000,  rents:[50000,80000,120000,160000,200000],tercia:6},
  'Edad de bronce':    { price:42000, house:21000, rent:6300,  rents:[52500,84000,126000,168000,210000],tercia:6},
  'Edad de hierro':    { price:44000, house:22000, rent:6600,  rents:[55000,88000,132000,176000,220000],tercia:6},
  'Planeta Tierra':    { price:46000, house:23000, rent:6900,  rents:[57500,92000,138000,184000,230000],tercia:7},
  'Marte':             { price:48000, house:24000, rent:7200,  rents:[60000,96000,144000,192000,240000],tercia:7},
  'Saturno':           { price:50000, house:25000, rent:7500,  rents:[62500,100000,150000,200000,250000],tercia:7},
  'Inglaterra':        { price:52000, house:26000, rent:7800,  rents:[65000,104000,156000,208000,260000],tercia:8},
  'España':            { price:54000, house:27000, rent:8100,  rents:[67500,108000,162000,216000,270000],tercia:8},
  'Portugal':          { price:56000, house:28000, rent:8400,  rents:[70000,112000,168000,224000,280000],tercia:8},
  'Templarios':        { price:58000, house:29000, rent:8700,  rents:[72500,116000,174000,232000,290000],tercia:9},
  'Romanos':           { price:60000, house:30000, rent:9000,  rents:[75000,120000,180000,240000,300000],tercia:9},
  'Vikingos':          { price:58000, house:29000, rent:8700,  rents:[72500,116000,174000,232000,290000],tercia:9},
  'Amazonas':          { price:20000, house:10000, rent:3000,  rents:[25000,40000,60000,80000,100000], tercia:10},
  'Congo':             { price:30000, house:15000, rent:4500,  rents:[37500,60000,90000,120000,150000], tercia:10},
  'Australia':         { price:40000, house:20000, rent:6000,  rents:[50000,80000,120000,160000,200000],tercia:10},
  'UNAM':              { price:18000, house:9000,  rent:2700,  rents:[22500,36000,54000,72000,90000],  tercia:11},
  'POLI':              { price:28000, house:14000, rent:4200,  rents:[35000,56000,84000,112000,140000],tercia:11},
  'TEC Pachuca':       { price:38000, house:19000, rent:5700,  rents:[47500,76000,114000,152000,190000],tercia:11},
  'Ayer':              { price:12000, house:6000,  rent:1800,  rents:[15000,24000,36000,48000,60000],  tercia:12},
  'Hoy':               { price:32000, house:16000, rent:4800,  rents:[40000,64000,96000,128000,160000], tercia:12},
  'Mañana':            { price:52000, house:26000, rent:7800,  rents:[65000,104000,156000,208000,260000],tercia:12},
  'Tuzobus':           { price:16000, house:8000,  rent:2400,  rents:[20000,32000,48000,64000,80000],  tercia:13},
  'Metro':             { price:36000, house:18000, rent:5400,  rents:[45000,72000,108000,144000,180000],tercia:13},
  'Taxi':              { price:56000, house:28000, rent:8400,  rents:[70000,112000,168000,224000,280000],tercia:13},
  'Era de hielo':      { price:14000, house:7000,  rent:2100,  rents:[17500,28000,42000,56000,70000],  tercia:14},
  'Antropoceno':       { price:34000, house:17000, rent:5100,  rents:[42500,68000,102000,136000,170000],tercia:14},
  'Interplanetaria':   { price:54000, house:27000, rent:8100,  rents:[67500,108000,162000,216000,270000],tercia:14},
};

// Board layout: 60 positions
const BOARD_SPACES = [
  { id:1,  name:'Salida',              type:'start' },
  { id:2,  name:'Era de hielo',        type:'property' },
  { id:3,  name:'Ayer',                type:'property' },
  { id:4,  name:'Trampa',              type:'trap' },
  { id:5,  name:'Triásico',            type:'property' },
  { id:6,  name:'Rusia',               type:'property' },
  { id:7,  name:'Sorpresa',            type:'surprise' },
  { id:8,  name:'Amazonas',            type:'property' },
  { id:9,  name:'UNAM',                type:'property' },
  { id:10, name:'Marte',               type:'property' },
  { id:11, name:'Trampa',              type:'trap' },
  { id:12, name:'Inglaterra',          type:'property' },
  { id:13, name:'Jurásico',            type:'property' },
  { id:14, name:'Tuzobus',             type:'property' },
  { id:15, name:'Lobby',               type:'neutral' },
  { id:16, name:'Imperio Maya',        type:'property' },
  { id:17, name:'Sorpresa',            type:'surprise' },
  { id:18, name:'Metro',               type:'property' },
  { id:19, name:'Congo',               type:'property' },
  { id:20, name:'Hoy',                 type:'property' },
  { id:21, name:'Trampa',              type:'trap' },
  { id:22, name:'Planeta Tierra',      type:'property' },
  { id:23, name:'España',              type:'property' },
  { id:24, name:'POLI',                type:'property' },
  { id:25, name:'Cretácico',           type:'property' },
  { id:26, name:'Canadá',              type:'property' },
  { id:27, name:'Sorpresa',            type:'surprise' },
  { id:28, name:'Templarios',          type:'property' },
  { id:29, name:'Edad de piedra',      type:'property' },
  { id:30, name:'Calabozo',            type:'jail' },
  { id:31, name:'Taxi',                type:'property' },
  { id:32, name:'Antropoceno',         type:'property' },
  { id:33, name:'Trampa',              type:'trap' },
  { id:34, name:'Imperio Chino',       type:'property' },
  { id:35, name:'Saturno',             type:'property' },
  { id:36, name:'Sorpresa',            type:'surprise' },
  { id:37, name:'Mañana',              type:'property' },
  { id:38, name:'Australia',           type:'property' },
  { id:39, name:'Trampa',              type:'trap' },
  { id:40, name:'Romanos',             type:'property' },
  { id:41, name:'TEC Pachuca',         type:'property' },
  { id:42, name:'Sorpresa',            type:'surprise' },
  { id:43, name:'NorCorea',            type:'property' },
  { id:44, name:'Edad de hierro',      type:'property' },
  { id:45, name:'Sorpresa',            type:'surprise' },
  { id:46, name:'Alemania Nazi',       type:'property' },
  { id:47, name:'Campamento',          type:'neutral' },
  { id:48, name:'Imperio Mexica',      type:'property' },
  { id:49, name:'Trampa',              type:'trap' },
  { id:50, name:'Estación Meteorológica', type:'neutral' },
  { id:51, name:'Vikingos',            type:'property' },
  { id:52, name:'Interplanetaria',     type:'property' },
  { id:53, name:'Sorpresa',            type:'surprise' },
  { id:54, name:'China',               type:'property' },
  { id:55, name:'Imperio Tlaxcalteca', type:'property' },
  { id:56, name:'Edad de bronce',      type:'property' },
  { id:57, name:'Sorpresa',            type:'surprise' },
  { id:58, name:'EU',                  type:'property' },
  { id:59, name:'Unión Soviética',     type:'property' },
  { id:60, name:'Portugal',            type:'property' },
];

// Surprise cards (placeholder - player gets benefit)
const SURPRISE_CARDS = [
  { text: '¡Bonificación de viaje! Recibe $15,000 del banco.', effect: (player) => { player.money += 15000; } },
  { text: '¡Premio al viajero! Recibe $20,000 del banco.', effect: (player) => { player.money += 20000; } },
  { text: '¡Descubrimiento arqueológico! Avanza 5 casillas.', effect: (player, game) => { game.movePlayer(player, 5); } },
  { text: '¡Viento a favor! Avanza 3 casillas.', effect: (player, game) => { game.movePlayer(player, 3); } },
  { text: '¡Tesoro encontrado! Recibe $25,000.', effect: (player) => { player.money += 25000; } },
  { text: '¡Patrocinador generoso! Recibe $10,000.', effect: (player) => { player.money += 10000; } },
  { text: '¡Mapa secreto! Muévete a la casilla Lobby (15).', effect: (player, game) => { game.teleportPlayer(player, 14); } },
  { text: '¡Alianza estratégica! Cobra $5,000 de cada jugador.', effect: (player, game) => { game.collectFromAll(player, 5000); } },
];

// Trap cards
const TRAP_CARDS = [
  { text: '¡Tormenta tropical! Pierde 2 turnos.', effect: (player) => { player.skipTurns += 2; } },
  { text: '¡Impuesto de viaje! Paga $10,000 al banco.', effect: (player) => { player.money -= 10000; } },
  { text: '¡Motor averiado! Pierde 1 turno.', effect: (player) => { player.skipTurns += 1; } },
  { text: '¡Multa aduanera! Paga $15,000 al banco.', effect: (player) => { player.money -= 15000; } },
  { text: '¡Retroceso! Muévete 3 casillas hacia atrás.', effect: (player, game) => { game.movePlayer(player, -3); } },
  { text: '¡Deuda de viaje! Paga $8,000 al banco.', effect: (player) => { player.money -= 8000; } },
];