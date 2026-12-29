import test from 'node:test'
import assert from 'node:assert/strict'
import {
    isSupportedCurrency,
    isSupportedLanguage,
    workspaceLocale
} from '../localization.js'

test('supports the selected interface languages and locale formatting', () => {
    for (const [language, locale] of [
        ['en', 'en-US'],
        ['id', 'id-ID'],
        ['es', 'es-ES'],
        ['fr', 'fr-FR'],
        ['de', 'de-DE'],
        ['ms', 'ms-MY'],
        ['vi', 'vi-VN']
    ]) {
        assert.equal(isSupportedLanguage(language), true)
        assert.equal(workspaceLocale({language_code: language}), locale)
    }
    assert.equal(isSupportedLanguage('xx'), false)
    assert.equal(workspaceLocale({language_code: 'xx'}), 'en-US')
})

test('supports requested currencies and rejects unknown currency codes', () => {
    for (const currency of ['USD', 'MYR', 'SGD', 'THB', 'VND', 'PHP', 'EUR']) {
        assert.equal(isSupportedCurrency(currency), true)
    }
    assert.equal(isSupportedCurrency('XXX'), false)
})

test('formats every selectable currency with each supported locale', () => {
    const languages = ['en', 'id', 'es', 'fr', 'de', 'ms', 'vi']
    const currencies = ['AUD', 'EUR', 'GBP', 'IDR', 'JPY', 'MYR', 'PHP', 'SGD', 'THB', 'USD', 'VND']
    for (const language of languages) {
        for (const currency of currencies) {
            assert.doesNotThrow(() => new Intl.NumberFormat(
                workspaceLocale({language_code: language}),
                {style: 'currency', currency}
            ).format(1234.56))
        }
    }
})
