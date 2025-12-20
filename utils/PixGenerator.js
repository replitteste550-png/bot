// utils/PixGenerator.js
const qrcode = require('qrcode');

/**
 * Gera um QR Code para uma chave PIX.
 * @param {string} pixKey - A chave PIX.
 * @returns {Promise<string>} - Uma Promise que resolve para o buffer da imagem PNG em Base64.
 */
async function generatePixQrCode(pixKey) {
    try {
        // O PIX usa o formato BR Code, mas para fins de demonstração e simplicidade,
        // vamos gerar um QR Code simples com a chave PIX.
        // Em um ambiente real, seria necessário um payload PIX completo.
        const qrCodeDataURL = await qrcode.toDataURL(pixKey, { type: 'image/png' });
        
        // Retorna apenas a parte Base64 da Data URL
        return qrCodeDataURL.split(',')[1];
    } catch (err) {
        console.error('Erro ao gerar QR Code PIX:', err);
        throw new Error('Não foi possível gerar o QR Code para a chave PIX fornecida.');
    }
}

module.exports = { generatePixQrCode };
