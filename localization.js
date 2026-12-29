export const SUPPORTED_LANGUAGES = Object.freeze({
    en: {name: 'English', locale: 'en-US'},
    id: {name: 'Bahasa Indonesia', locale: 'id-ID'},
    es: {name: 'Español', locale: 'es-ES'},
    fr: {name: 'Français', locale: 'fr-FR'},
    de: {name: 'Deutsch', locale: 'de-DE'},
    ms: {name: 'Bahasa Melayu', locale: 'ms-MY'},
    vi: {name: 'Tiếng Việt', locale: 'vi-VN'}
})

export const SUPPORTED_CURRENCIES = Object.freeze({
    AUD: 'Australian dollar',
    EUR: 'Euro',
    GBP: 'Pound sterling',
    IDR: 'Indonesian rupiah',
    JPY: 'Japanese yen',
    MYR: 'Malaysian ringgit',
    PHP: 'Philippine peso',
    SGD: 'Singapore dollar',
    THB: 'Thai baht',
    USD: 'US dollar',
    VND: 'Vietnamese dong'
})

export const workspaceLocale = (preferences = {}) =>
    SUPPORTED_LANGUAGES[preferences.language_code]?.locale || SUPPORTED_LANGUAGES.en.locale

export const isSupportedLanguage = (languageCode) =>
    Object.hasOwn(SUPPORTED_LANGUAGES, languageCode)

export const isSupportedCurrency = (currencyCode) =>
    Object.hasOwn(SUPPORTED_CURRENCIES, currencyCode)
