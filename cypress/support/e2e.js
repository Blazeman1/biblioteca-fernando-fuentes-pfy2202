// Se carga antes de cada archivo de pruebas E2E.
// @testing-library/cypress agrega cy.findByRole, cy.findByText, cy.findByLabelText...:
// las mismas consultas "como un usuario" que se usan con React Testing Library.
import '@testing-library/cypress/add-commands';
import './commands';
import './cobertura';
