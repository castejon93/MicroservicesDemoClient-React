// jest.setup.cjs
// This runs before every test file.
// It extends Jest's 'expect' with DOM-specific matchers from @testing-library/jest-dom.
// Example: expect(element).toBeInTheDocument(), .toHaveTextContent(), .toBeDisabled()

require('@testing-library/jest-dom');

// Polyfill TextEncoder / TextDecoder for jsdom.
// react-router-dom (v7+) uses the WHATWG URL API internally which requires
// TextEncoder. jsdom does not provide it, so we pull it from Node's 'util'.
const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Stub window.location so jsdom does not throw "Not implemented: navigation"
// when production code assigns window.location.href (e.g. redirect to /login
// after a failed token refresh). Navigation is meaningless in unit tests.
delete window.location;
window.location = { href: '', assign: jest.fn(), replace: jest.fn() };