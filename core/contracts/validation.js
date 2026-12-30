'use strict';

function assertNonEmptyString(value, field) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`${field} deve ser um texto não vazio`);
  }
}

function assertFiniteNumber(value, field) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${field} deve ser um número finito`);
  }
}

function assertArray(value, field) {
  if (!Array.isArray(value)) {
    throw new TypeError(`${field} deve ser uma lista`);
  }
}

function copyStringList(value, field) {
  assertArray(value, field);
  value.forEach((item, index) => assertNonEmptyString(item, `${field}[${index}]`));
  return value.slice();
}

module.exports = { assertNonEmptyString, assertFiniteNumber, assertArray, copyStringList };
