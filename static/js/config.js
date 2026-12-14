/**
 * Configurações globais da Árvore de Natal do Rei 2K26.
 * Substitua API_URL caso publique uma nova implantação do Google Apps Script.
 */
const API_URL = 'https://script.google.com/macros/s/AKfycbyCD_XQ-W0hIrYCPr4Gb81zSqCsIJHYgX1RmhCJtu60dOCzBUIJjpK1Qij3d9uAx9o/exec';

const ITENS_POR_PAGINA = 12;

const CATALOGO_ENFEITES = [
  { slug: 'bola_dourada', nome: 'Bola Dourada', svgPath: './static/img/enfeites/bola_dourada.svg' },
  { slug: 'bengala', nome: 'Bengala', svgPath: './static/img/enfeites/bengala.svg' },
  { slug: 'presente', nome: 'Presente', svgPath: './static/img/enfeites/presente.svg' },
  { slug: 'boneco_neve', nome: 'Boneco Neve', svgPath: './static/img/enfeites/boneco_neve.svg' },
  { slug: 'biscoito', nome: 'Biscoito', svgPath: './static/img/enfeites/biscoito.svg' },
  { slug: 'estrela', nome: 'Estrela', svgPath: './static/img/enfeites/estrela.svg' },
  { slug: 'meia', nome: 'Meia', svgPath: './static/img/enfeites/meia.svg' },
  { slug: 'chocotone', nome: 'Chocotone', svgPath: './static/img/enfeites/chocotone.svg' }
];
