export const validateLaunchConfig = (env = process.env, options = {}) => {
    const production = options.production ?? env.NODE_ENV === 'production'
    const errors = []
    const warnings = []

    for (const name of ['MYSQL_HOST', 'MYSQL_DATABASE']) {
        if (!String(env[name] || '').trim()) errors.push(`${name} must be set`)
    }
    if (production && !String(env.MYSQL_USERNAME || '').trim()) {
        errors.push('MYSQL_USERNAME must be set')
    }

    if (production) {
        if (!String(env.SESSION_SECRET || '').trim()) {
            errors.push('SESSION_SECRET must be set in production')
        }
        for (const name of ['MIDTRANS_SERVER_KEY', 'MIDTRANS_CLIENT_KEY', 'MIDTRANS_MONTHLY_AMOUNT_IDR']) {
            if (!String(env[name] || '').trim()) errors.push(`${name} must be set in production`)
        }
        if (!String(env.BACKUP_ENCRYPTION_KEY || '').trim()) {
            errors.push('BACKUP_ENCRYPTION_KEY must be set in production')
        }
    } else if (!env.SESSION_SECRET) {
        warnings.push('SESSION_SECRET is unset; active sessions will expire when the server restarts')
    }

    const amount = Number(env.MIDTRANS_MONTHLY_AMOUNT_IDR)
    if (env.MIDTRANS_MONTHLY_AMOUNT_IDR !== undefined
        && (!Number.isSafeInteger(amount) || amount <= 0)) {
        errors.push('MIDTRANS_MONTHLY_AMOUNT_IDR must be a positive whole number')
    }

    if (env.MIDTRANS_IS_PRODUCTION === 'true'
        && (!env.MIDTRANS_SERVER_KEY || !env.MIDTRANS_CLIENT_KEY)) {
        errors.push('MIDTRANS_SERVER_KEY and MIDTRANS_CLIENT_KEY must be set for live Midtrans')
    }

    const backupKey = String(env.BACKUP_ENCRYPTION_KEY || '').trim()
    if (backupKey) {
        try {
            if (Buffer.from(backupKey, 'base64').length !== 32) {
                errors.push('BACKUP_ENCRYPTION_KEY must decode to exactly 32 bytes')
            }
        } catch {
            errors.push('BACKUP_ENCRYPTION_KEY must be valid base64')
        }
    }

    return {production, errors, warnings}
}
