import test from 'node:test'
import assert from 'node:assert/strict'
import {validateLaunchConfig} from '../launch-config.js'

const baseEnv = {
    MYSQL_HOST: '127.0.0.1',
    MYSQL_USERNAME: 'root',
    MYSQL_PASSWORD: '',
    MYSQL_DATABASE: 'inventory',
    SESSION_SECRET: 'test-secret',
    MIDTRANS_SERVER_KEY: 'sandbox-key',
    MIDTRANS_CLIENT_KEY: 'sandbox-client',
    MIDTRANS_MONTHLY_AMOUNT_IDR: '100000'
}

test('development config accepts a development database setup', () => {
    const result = validateLaunchConfig(baseEnv, {production: false})
    assert.deepEqual(result.errors, [])
})

test('production config rejects missing required settings', () => {
    const result = validateLaunchConfig({
        MYSQL_HOST: '127.0.0.1',
        MYSQL_DATABASE: 'inventory'
    }, {production: true})
    assert.equal(result.errors.length >= 6, true)
})

test('monthly billing amount must be a positive integer', () => {
    const result = validateLaunchConfig({
        ...baseEnv,
        MIDTRANS_MONTHLY_AMOUNT_IDR: '99.50'
    }, {production: false})
    assert.equal(result.errors.includes('MIDTRANS_MONTHLY_AMOUNT_IDR must be a positive whole number'), true)
})

test('backup key must decode to 32 bytes', () => {
    const result = validateLaunchConfig({
        ...baseEnv,
        BACKUP_ENCRYPTION_KEY: 'dGVzdA=='
    }, {production: false})
    assert.equal(result.errors.includes('BACKUP_ENCRYPTION_KEY must decode to exactly 32 bytes'), true)
})
