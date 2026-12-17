import * as suites from '../base/tags.ts';

const tags = new Set(Object.values(suites));
const modifiers = new Set(['only', 'skip', 'fixme', 'fail']);

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: { missing: 'Assign a suite from base/tags.ts to this test or an enclosing test.describe().' },
  },
  create(context) {
    const { sourceCode } = context;
    const testReferences = new Set();
    const suiteReferences = new Set();

    function collectReferences(node, references) {
      const [variable] = sourceCode.getDeclaredVariables(node);
      for (const reference of variable.references) references.add(reference.identifier);
    }

    function isTest(node) {
      return node?.name === 'test' || testReferences.has(node);
    }

    function isSuite(node) {
      return node?.type === 'Literal' ? tags.has(node.value) : suiteReferences.has(node);
    }

    function isTestDeclaration({ callee, arguments: args }) {
      if (isTest(callee)) return true;
      if (!isTest(callee.object) || !modifiers.has(callee.property?.name)) return false;
      if (callee.property.name === 'only' || args.length === 3) return true;

      // Distinguish test.skip(title, callback) from test.skip(condition, reason).
      if (args.length !== 2) return false;
      const callback = args[1];
      if (['ArrowFunctionExpression', 'FunctionExpression'].includes(callback.type)) return true;
      const type = sourceCode.parserServices.getTypeAtLocation?.(callback);
      return type ? type.getCallSignatures().length > 0 : callback.type === 'Identifier';
    }

    function hasSuite(call) {
      if (call.arguments.length < 3) return false;
      // Only an explicit tag after the last spread guarantees a suite.
      const property = call.arguments[1].properties?.findLast(
        (item) => item.type === 'SpreadElement' || item.key?.name === 'tag' || item.key?.value === 'tag',
      );
      const tag = property?.value;
      return tag?.type === 'ArrayExpression' ? tag.elements.some(isSuite) : isSuite(tag);
    }

    function isDescribe(node) {
      if (node.type !== 'CallExpression') return false;
      let callee = node.callee;
      while (callee.type === 'MemberExpression') {
        if (callee.property.name === 'describe') return isTest(callee.object);
        callee = callee.object;
      }
      return false;
    }

    function hasInheritedSuite(node) {
      return sourceCode.getAncestors(node).some((parent) => isDescribe(parent) && hasSuite(parent));
    }

    return {
      ImportDefaultSpecifier(node) {
        if (['@playwright/test', 'playwright/test'].includes(node.parent.source.value)) {
          collectReferences(node, testReferences);
        }
      },
      ImportSpecifier(node) {
        if (node.imported.name === 'test') collectReferences(node, testReferences);
        if (!/(?:^|\/)base\/tags(?:\.[jt]s)?$/.test(node.parent.source.value)) return;
        if (!Object.hasOwn(suites, node.imported.name)) return;
        collectReferences(node, suiteReferences);
      },
      VariableDeclarator(node) {
        if (node.id.type !== 'Identifier' || node.init?.type !== 'CallExpression') return;
        const { callee } = node.init;
        if (callee.property?.name === 'extend' && isTest(callee.object)) collectReferences(node, testReferences);
      },
      CallExpression(node) {
        if (!isTestDeclaration(node) || hasSuite(node) || hasInheritedSuite(node)) return;
        context.report({ node, messageId: 'missing' });
      },
    };
  },
};
