// FLUJO 3: usuarios (API REST) con los libros que tienen prestados y sus
// fechas (API GraphQL), filtros en Redux y ficha de cada usuario.
describe('Usuarios y sus préstamos', () => {
  it('lista cada usuario con sus libros prestados y permite filtrarlos', () => {
    cy.visit('/usuarios');
    cy.findByText('16 usuarios · 33 préstamos activos · 7 atrasados').should('be.visible');
    cy.findAllByTestId('usuario').should('have.length', 16);

    cy.findByRole('list', { name: 'Libros prestados a Antonia Martínez' })
      .findAllByTestId('prestamo')
      .should('have.length', 2)
      .last()
      .within(() => {
        cy.findByRole('link', { name: 'Cien años de soledad' }).should('be.visible');
        cy.contains('Gabriel García Márquez').should('be.visible');
        cy.contains('ISBN 978-956-00-0001-9').should('be.visible');
        cy.findByText('Préstamo').should('be.visible');
        cy.findByText('Devolución').should('be.visible');
        cy.findByText('Atrasado 4 días').should('be.visible');
      });

    cy.findByRole('button', { name: 'Con atrasos' }).click();
    cy.findAllByTestId('usuario').should('have.length', 7);
    cy.findByLabelText('Tipo de usuario').select('Docente');
    cy.findAllByTestId('usuario').should('have.length', 2);
    cy.findByLabelText('Buscar por nombre o correo').type('agustin');
    cy.findAllByTestId('usuario').should('have.length', 1).and('contain', 'Agustín Espinoza');
  });

  it('abre la ficha de un usuario con sus préstamos e historial y vuelve con los filtros intactos', () => {
    cy.visit('/usuarios');
    cy.findByRole('button', { name: 'Con atrasos' }).click();
    cy.findByRole('link', { name: 'Agustín Espinoza' }).click();

    cy.location('pathname').should('eq', '/usuarios/u12');
    cy.findByRole('heading', { level: 1, name: 'Agustín Espinoza' }).should('be.visible');
    cy.findByText('agustin.espinoza@correo.cl').should('be.visible');
    cy.findByRole('list', { name: 'Libros prestados' })
      .findAllByTestId('prestamo')
      .should('have.length', 2)
      .then((filas) => {
        expect(filas.eq(0)).to.contain('Don Quijote de la Mancha').and.to.contain('Vigente');
        expect(filas.eq(1)).to.contain('El nombre de la rosa').and.to.contain('Atrasado 1 día');
      });
    cy.findByRole('list', { name: 'Historial de préstamos' }).should('contain', 'Las venas abiertas de América Latina');

    cy.findByRole('navigation', { name: 'Ruta de navegación' }).findByRole('link', { name: 'Usuarios' }).click();
    cy.findByRole('button', { name: 'Con atrasos' }).should('have.attr', 'aria-pressed', 'true');
    cy.findAllByTestId('usuario').should('have.length', 7);
  });
});
