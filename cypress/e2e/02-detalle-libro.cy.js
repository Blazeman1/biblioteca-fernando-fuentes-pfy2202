// FLUJO 2: la ficha de un libro: copias (REST) y préstamos con sus usuarios
// y fechas (GraphQL).
describe('Ficha de un libro', () => {
  it('muestra las copias, quién tiene cada una y el historial, y enlaza a los usuarios', () => {
    cy.abrirCatalogo('novela');
    cy.findByRole('link', { name: 'Cien años de soledad' }).click();

    cy.location('pathname').should('eq', '/libros/978-956-00-0001-9');
    cy.findByRole('heading', { level: 1, name: 'Cien años de soledad' }).should('be.visible');
    cy.title().should('eq', 'Cien años de soledad · Lecturas para Todos');
    cy.findByRole('region', { name: 'Copias' })
      .should('contain', 'Sin copias disponibles')
      .and('contain', '3 prestadas de 3');

    cy.findByRole('list', { name: 'Préstamos en curso' })
      .findAllByTestId('prestamo')
      .should('have.length', 3)
      .then((filas) => {
        expect(filas.eq(0)).to.contain('Camila Rojas').and.to.contain('Vence en 9 días');
        expect(filas.eq(1)).to.contain('Valentina Muñoz').and.to.contain('Vence mañana');
        expect(filas.eq(2)).to.contain('Antonia Martínez').and.to.contain('Atrasado 4 días');
        expect(filas.eq(2)).to.contain('Préstamo').and.to.contain('Devolución');
      });
    cy.findByRole('list', { name: 'Préstamos anteriores' })
      .should('contain', 'Lucas Navarro')
      .and('contain', 'Devuelto');

    cy.findByRole('link', { name: 'Antonia Martínez' }).click();
    cy.location('pathname').should('eq', '/usuarios/u07');
    cy.findByRole('heading', { level: 1, name: 'Antonia Martínez' }).should('be.visible');
  });

  it('la ruta de navegación vuelve al catálogo filtrado por el género del libro', () => {
    cy.visit('/libros/978-956-00-0031-6');
    cy.findByRole('heading', { level: 1, name: 'El hobbit' }).should('be.visible');
    cy.findByRole('navigation', { name: 'Ruta de navegación' }).findByRole('link', { name: 'Fantasía' }).click();
    cy.location('search').should('eq', '?genero=fantasia');
    cy.findByRole('button', { name: 'Fantasía (4)' }).should('have.attr', 'aria-pressed', 'true');
    cy.findAllByTestId('libro').should('have.length', 4);
  });
});
