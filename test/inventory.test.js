import test from 'node:test'
import assert from 'node:assert/strict'
import {createInventoryDeductHandler} from '../inventory.js'

const makeResponse = () => ({
    statusCode: 200,
    body: null,
    status(code) {
        this.statusCode = code
        return this
    },
    json(body) {
        this.body = body
        return this
    }
})

const makeDatabase = ({quantity = 10, rows = null, failOn = null} = {}) => {
    const calls = []
    const connection = {
        async beginTransaction() { calls.push('begin') },
        async execute(query, params) {
            calls.push({query, params})
            if (failOn && query.includes(failOn)) throw new Error('simulated database failure')
            if (query.startsWith('SELECT')) return [rows || [{quantity: String(quantity)}]]
            return [{affectedRows: 1}]
        },
        async commit() { calls.push('commit') },
        async rollback() { calls.push('rollback') },
        release() { calls.push('release') }
    }
    return {calls, database: {async getConnection() { return connection }}}
}

test('rejects invalid quantities before opening a database connection', async () => {
    let connectionRequested = false
    const handler = createInventoryDeductHandler({
        async getConnection() {
            connectionRequested = true
            throw new Error('should not connect')
        }
    })
    const response = makeResponse()

    await handler({body: {itemId: 1, warehouseId: 2, quantity: 0}}, response)

    assert.equal(response.statusCode, 400)
    assert.equal(connectionRequested, false)
})

test('deducts stock and writes a matching OUT transaction atomically', async () => {
    const {calls, database} = makeDatabase({quantity: 10})
    const broadcasts = []
    const handler = createInventoryDeductHandler(database)
    const response = makeResponse()

    await handler({
        body: {itemId: 3, warehouseId: 4, quantity: 2.5},
        io: {emit: (...event) => broadcasts.push(event)}
    }, response)

    assert.equal(response.statusCode, 200)
    assert.equal(response.body.newStock, 7.5)
    assert.deepEqual(calls[0], 'begin')
    assert.deepEqual(calls[calls.length - 2], 'commit')
    assert.deepEqual(calls[calls.length - 1], 'release')
    const update = calls.find((call) => typeof call === 'object' && call.query.startsWith('UPDATE'))
    assert.deepEqual(update.params, [7.5, 3, 4])
    const journal = calls.find((call) => typeof call === 'object' && call.query.startsWith('INSERT'))
    assert.deepEqual(journal.params, [3, 4, -2.5])
    assert.deepEqual(broadcasts, [['stockUpdated', {itemId: 3, warehouseId: 4, newStock: 7.5}]])
})

test('rejects a deduction exceeding stock and rolls back without broadcasting', async () => {
    const {calls, database} = makeDatabase({quantity: 1})
    const handler = createInventoryDeductHandler(database)
    const response = makeResponse()

    await handler({body: {itemId: 3, warehouseId: 4, quantity: 2}}, response)

    assert.equal(response.statusCode, 409)
    assert.ok(calls.includes('rollback'))
    assert.ok(!calls.includes('commit'))
    assert.equal(calls.filter((call) => typeof call === 'object' && call.query.startsWith('UPDATE')).length, 0)
})

test('reports database failures as server errors and releases the connection', async () => {
    const {calls, database} = makeDatabase({quantity: 10, failOn: 'UPDATE inventory'})
    const handler = createInventoryDeductHandler(database)
    const response = makeResponse()
    const originalConsoleError = console.error
    console.error = () => {}
    try {
        await handler({body: {itemId: 3, warehouseId: 4, quantity: 2}}, response)
    } finally {
        console.error = originalConsoleError
    }

    assert.equal(response.statusCode, 500)
    assert.ok(calls.includes('rollback'))
    assert.ok(calls.includes('release'))
})
