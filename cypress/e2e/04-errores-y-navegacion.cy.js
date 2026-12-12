// FLUJO 4: errores del servidor y direcciones que no existen.
describe('Errores y navegación', () => {
  it('si el servidor falla muestra un mensaje claro y se recupera al reintentar', () => {
    cy.abrirCatalogo();
    // Desde el simulador de la app, ambas APIs pasan a responder siempre 500.
    cy.elegirEscenario('Error 500');
    cy.findByRole('navigation', { name: 'Principal' }).findByRole('link', { name: 'Usuarios' }).click();
    // La app reintenta dos veces antes de rendirse.
    cy.findByRole('heading', { name: 'El servidor tuvo un problema' }, { timeout: 15000 }).should('be.visible');
    cy.findByText(/código 500 · 3 intentos/).should('be.visible');

    cy.elegirEscenario('Normal');
    cy.findByRole('button', { name: 'Reintentar' }).click();
    cy.findAllByTestId('usuario').should('have.length', 16);
    cy.findAllByRole('list', { name: /Libros prestados a/ }).should('have.length', 14);
  });

  it('informa un libro, un usuario o un género inexistente y una ruta desconocida', () => {
    cy.visit('/libros/978-956-00-9999-0');
    cy.findByRole('heading', { name: 'No encontramos lo que buscas' }).should('be.visible');
    cy.findByText('No existe un libro con ISBN 978-956-00-9999-0.').should('be.visible');
    cy.findByRole('button', { name: 'Reintentar' }).should('not.exist'); // Un 404 no se reintenta

    cy.visit('/usuarios/u99');
    cy.findByText('No existe el usuario "u99".').should('be.visible');
    cy.visit('/?genero=teatro');
    cy.findByText('No existe el género "teatro".').should('be.visible');

    cy.visit('/prestamos/antiguos');
    cy.findByRole('heading', { name: 'Esta página no está en nuestros estantes' }).should('be.visible');
    cy.findByRole('link', { name: 'Ir al catálogo' }).click();
    cy.location('pathname').should('eq', '/');
    cy.findAllByTestId('libro').should('have.length', 45);
  });
});
