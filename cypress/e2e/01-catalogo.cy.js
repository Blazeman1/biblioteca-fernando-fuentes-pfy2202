// FLUJO 1: explorar el catálogo por género (API REST) con sus copias y
// prestatarios (API GraphQL), y filtrar la lista (estado en Redux).
describe('Catálogo por género', () => {
  it('lista los libros por género (máximo 10) con copias y quién los tiene', () => {
    cy.abrirCatalogo();
    cy.get('[aria-label="Cifras de la biblioteca"]')
      .should('contain', 'Títulos48')
      .and('contain', 'Copias prestadas33');

    // "Todos": una sección por género; Novela tiene 13 libros y muestra 10.
    cy.get('main h2').should('have.length', 8);
    cy.findByRole('list', { name: 'Libros de Novela' }).find('[data-testid="libro"]').should('have.length', 10);
    cy.findByText('Mostrando 10 de 13 libros (máximo 10 por género)').should('be.visible');

    // Filtrar por un género deja el filtro en la URL.
    cy.findByRole('button', { name: 'Poesía (6)' }).click();
    cy.location('search').should('eq', '?genero=poesia');
    cy.get('main h2').should('have.length', 1).and('have.text', 'Poesía');
    cy.findAllByTestId('libro').should('have.length', 6);

    cy.tarjetaDeLibro('Veinte poemas de amor y una canción desesperada').within(() => {
      cy.findByText('Pablo Neruda', { exact: false }).should('be.visible');
      cy.contains('ISBN 978-956-00-0019-').should('be.visible');
      cy.findByText('1 disponible').should('be.visible');
      cy.findByText('2 prestadas de 3').should('be.visible');
      cy.findByRole('list', { name: 'Prestado a' }).within(() => {
        cy.contains('li', 'Florencia Morales').should('contain', 'Vence mañana');
        cy.contains('li', 'Sofía Herrera').should('contain', 'Atrasado 16 días');
      });
    });
  });

  it('busca, filtra por disponibilidad y conserva los filtros al volver de un libro', () => {
    cy.abrirCatalogo();
    cy.findByLabelText('Disponibilidad').select('Sin copias disponibles');
    cy.findAllByTestId('libro').should('have.length', 2);
    cy.findAllByTestId('libro').eq(0).should('contain', 'Cien años de soledad');
    cy.findAllByTestId('libro').eq(1).should('contain', 'El hobbit');

    cy.findByLabelText('Buscar en la lista').type('TOLKIEN');
    cy.findAllByTestId('libro').should('have.length', 1);
    cy.findByRole('link', { name: 'El hobbit' }).click();
    cy.findByRole('heading', { level: 1, name: 'El hobbit' }).should('be.visible');

    // Los filtros viven en Redux: siguen ahí al volver.
    cy.go('back');
    cy.findByLabelText('Buscar en la lista').should('have.value', 'TOLKIEN');
    cy.findByLabelText('Disponibilidad').should('have.value', 'agotados');
    cy.findAllByTestId('libro').should('have.length', 1);

    cy.findByRole('button', { name: 'Quitar búsqueda y filtros' }).click();
    cy.findAllByTestId('libro').should('have.length', 45);
    cy.findByLabelText('Ordenar por').select('Más recientes');
    cy.findByRole('list', { name: 'Libros de Novela' })
      .find('h3')
      .first()
      .should('have.text', 'Los detectives salvajes');
  });
});
