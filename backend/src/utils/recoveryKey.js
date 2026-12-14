const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const generateRecoveryKey = async () => {
    const bytes = crypto.randomBytes(6).toString('hex').toUpperCase(); // 12 hex chars
    const plainKey = `WBPSC-${bytes.slice(0, 4)}-${bytes.slice(4, 8)}-${bytes.slice(8, 12)}`;
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(plainKey, salt);
    return { plainKey, hash };
};

module.exports = { generateRecoveryKey };