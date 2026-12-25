const REDACTED_KEYS = new Set([
    'password',
    'token',
    'authorization',
    'jwt',
    'secret',
    'apikey',
    'api_secret',
    'mongo_uri',
]);

const redact = (value) => {
    if (!value || typeof value !== 'object') return value;
    if (Array.isArray(value)) return value.map(redact);
    const out = {};
    for (const [k, v] of Object.entries(value)) {
        if (REDACTED_KEYS.has(k.toLowerCase())) {
            out[k] = '[REDACTED]';
        } else {
            out[k] = redact(v);
        }
    }
    return out;
};

const formatEntry = (level, message, meta = {}) => ({
    timestamp: new Date().toISOString(),
    level,
    message,
    ...redact(meta),
});

const notifyWebhook = async (entry) => {
    const webhookUrl = process.env.ERROR_MONITORING_WEBHOOK_URL;
    if (!webhookUrl) return;
    try {
        await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entry),
            signal: AbortSignal.timeout(3000),
        });
    } catch {
        // Never crash the app if monitoring webhook is unreachable
    }
};

const logger = {
    info: (message, meta) => {
        console.log(JSON.stringify(formatEntry('info', message, meta)));
    },
    warn: (message, meta) => {
        console.warn(JSON.stringify(formatEntry('warn', message, meta)));
    },
    error: (message, meta) => {
        const entry = formatEntry('error', message, meta);
        console.error(JSON.stringify(entry));
        notifyWebhook(entry);
    },
};

module.exports = logger;
