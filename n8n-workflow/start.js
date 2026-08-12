const { spawn, execSync } = require('child_process');

(async () => {
    console.log('🚀 Iniciando túnel seguro de Cloudflare...');

    // Ruta del ejecutable de cloudflared en Windows
    const cloudflaredPath = `"C:\\Program Files (x86)\\cloudflared\\cloudflared.exe"`;

    // 1. Lanzamos el proceso del túnel
    const tunnel = spawn(cloudflaredPath, ['tunnel', '--url', 'http://localhost:5678'], {
        shell: true
    });

    let tunnelUrl = '';

    // Escuchamos la salida de cloudflared para extraer la URL
    tunnel.stderr.on('data', (data) => {
        const output = data.toString();
        // Buscamos la URL .trycloudflare.com en los logs
        const match = output.match(/https:\/\/[a-zA-Z0-9-]+\.trycloudflare\.com/);
        if (match && !tunnelUrl) {
            tunnelUrl = match[0];
            console.log(`✅ Túnel Cloudflare activo en: ${tunnelUrl}`);
            iniciarN8n(tunnelUrl);
        }
    });

    function iniciarN8n(url) {
        console.log('🤖 Iniciando n8n...');
        const n8nProcess = spawn('npx', ['n8n', 'start'], {
            stdio: 'inherit',
            shell: true,
            env: {
                ...process.env,
                WEBHOOK_URL: url,
                N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS: 'true'
            }
        });

        process.on('SIGINT', () => {
            console.log('\n🛑 Cerrando túnel y n8n...');
            tunnel.kill();
            n8nProcess.kill('SIGINT');
            process.exit();
        });
    }
})();