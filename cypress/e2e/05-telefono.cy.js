// FLUJO 5: el recorrido completo en la pantalla de un teléfono.
describe('En un teléfono', () => {
  beforeEach(() => cy.viewport('iphone-x'));

  it('se usa sin desplazarse hacia el lado: catálogo, libro y usuario', () => {
    cy.abrirCatalogo();
    cy.sinDesbordeHorizontal();

    cy.findByRole('button', { name: 'Fantasía (4)' }).click();
    cy.findAllByTestId('libro').should('have.length', 4);
    cy.findByRole('link', { name: 'El hobbit' }).click();
    cy.findByRole('list', { name: 'Préstamos en curso' }).findAllByTestId('prestamo').should('have.length', 3);
    cy.sinDesbordeHorizontal();

    cy.findByRole('link', { name: 'Isidora Contreras' }).click();
    cy.findByRole('list', { name: 'Libros prestados' }).should('contain', 'Rayuela');
    cy.sinDesbordeHorizontal();
  });
});
