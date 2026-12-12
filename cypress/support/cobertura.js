// COBERTURA DE LAS PRUEBAS E2E (lado navegador).
// Cada vez que se carga la página (cy.visit, cy.reload) la app instrumentada
// crea un objeto window.__coverage__ nuevo. Se guarda una referencia a cada
// uno —sigue sumando mientras la persona navega dentro de la app— y al
// terminar la prueba se envían todos a Node (cypress/cobertura.js).
const coberturas = [];

Cypress.on('window:load', (ventana) => {
  if (ventana.__coverage__ && !coberturas.includes(ventana.__coverage__)) coberturas.push(ventana.__coverage__);
});

afterEach(() => {
  if (coberturas.length === 0) return; // App sin instrumentar (npm start): no hay nada que medir
  cy.task('coberturaAgregar', coberturas.splice(0), { log: false });
});
