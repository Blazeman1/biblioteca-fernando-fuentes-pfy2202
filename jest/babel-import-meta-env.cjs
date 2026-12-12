// Plugin de Babel para las pruebas: reemplaza `import.meta.env` (sintaxis de
// Vite que CommonJS no entiende) por `globalThis.__VITE_ENV__`, un objeto que
// jest/entorno.js define antes de cada archivo de pruebas.
module.exports = function importMetaEnv({ types: t }) {
  return {
    name: 'import-meta-env-para-jest',
    visitor: {
      MemberExpression(ruta) {
        const { object, property } = ruta.node;
        if (
          t.isMetaProperty(object) &&
          object.meta.name === 'import' &&
          object.property.name === 'meta' &&
          t.isIdentifier(property, { name: 'env' })
        ) {
          ruta.replaceWith(t.memberExpression(t.identifier('globalThis'), t.identifier('__VITE_ENV__')));
        }
      },
    },
  };
};
