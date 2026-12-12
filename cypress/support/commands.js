// Comandos propios de Cypress para acciones que se repiten en varias pruebas.

// Abre el panel "Simulador de API" (esquina inferior derecha) y elige cómo
// responde el servidor simulado: 'Normal', 'Servidor lento', 'Error 500'...
Cypress.Commands.add('elegirEscenario', (nombre) => {
  cy.contains('summary', 'Simulador de API').click();
  cy.findByRole('button', { name: nombre }).click();
});

// Verifica que la página no obligue a desplazarse hacia el lado.
Cypress.Commands.add('sinDesbordeHorizontal', () => {
  cy.document().then((doc) => {
    expect(doc.documentElement.scrollWidth, 'ancho del contenido').to.be.at.most(doc.documentElement.clientWidth);
  });
});

// Abre el catálogo en un género y espera a que estén los libros y sus prestatarios.
Cypress.Commands.add('abrirCatalogo', (genero) => {
  cy.visit(genero ? `/?genero=${genero}` : '/');
  cy.findAllByTestId('libro').should('have.length.at.least', 1);
  cy.findAllByRole('list', { name: 'Prestado a' }).should('have.length.at.least', 1);
});

// Tarjeta del catálogo de un libro, por su título.
Cypress.Commands.add('tarjetaDeLibro', (titulo) => cy.findByRole('link', { name: titulo }).closest('article'));
