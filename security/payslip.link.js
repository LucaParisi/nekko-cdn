const axios = require('axios');

/**
 * Payslips are confidential: the token of the link is random and lasts two minutes, and only the backend knows
 * which PDF it opens. Without the configuration nothing is served.
 */
async function sendPayslip(req, res, next) {
    const {PAYSLIP_LINK_URL, PAYSLIPS_FOLDER_PATH} = process.env;
    let file = null;
    if (PAYSLIP_LINK_URL && PAYSLIPS_FOLDER_PATH) {
        try {
            const response = await axios.get(`${PAYSLIP_LINK_URL}/${encodeURIComponent(req.params.token)}`, {timeout: 10000});
            file = response.data;
        } catch (error) {
            if (error.response?.status !== 404) console.error('Payslip link check failed:', error.message);
        }
    }

    res.set({'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'});
    const notFound = () => res.status(404).type('text/plain').send("Link scaduto: riapri la busta paga dall'app.");
    if (!file?.path) return notFound();

    res.type('application/pdf');
    res.set('Content-Disposition', `inline; filename="${file.fileName}"`);
    // `root` refuses any path that would leave the folder
    res.sendFile(file.path, {root: PAYSLIPS_FOLDER_PATH, cacheControl: false, dotfiles: 'deny'}, (error) => {
        if (!error) return;
        console.error('Payslip not sent:', error.message);
        if (res.headersSent) return next(error);
        res.removeHeader('Content-Disposition');
        notFound();
    });
}

module.exports = {
    sendPayslip
};
