/**
 * Testing Runner para Subida de Fotos
 * Este script guía la ejecución manual de los tests y documenta los resultados
 */

class UploadTestRunner {
    constructor() {
        this.results = {
            completed: 0,
            total: 15,
            successful: [],
            failed: [],
            bugs: []
        };
        this.currentTest = null;
    }

    /**
     * Ejecutar todos los tests
     */
    async runAllTests() {
        console.log('🧪 Iniciando Testing de Subida de Fotos...\n');
        
        // Preparación
        console.log('📋 PREPARACIÓN:');
        console.log('1. Abre la aplicación en el navegador');
        console.log('2. Abre DevTools (F12)');
        console.log('3. Prepara fotos de prueba (con y sin EXIF)\n');
        
        await this.pause('Presiona Enter cuando estés listo...');
        
        // 2.1 Selección de Fuente
        await this.runTest('TC-UPLOAD-001', 'Abrir modal de selección de fuente', this.test001);
        await this.runTest('TC-UPLOAD-002', 'Seleccionar cámara', this.test002);
        await this.runTest('TC-UPLOAD-003', 'Seleccionar galería', this.test003);
        await this.runTest('TC-UPLOAD-004', 'Cancelar selección', this.test004);
        
        // 2.2 Procesamiento de Fotos
        await this.runTest('TC-UPLOAD-005', 'Subir foto única', this.test005);
        await this.runTest('TC-UPLOAD-006', 'Subir múltiples fotos', this.test006);
        await this.runTest('TC-UPLOAD-007', 'Seleccionar/deseleccionar fotos en preview', this.test007);
        await this.runTest('TC-UPLOAD-008', 'Extracción de EXIF', this.test008);
        await this.runTest('TC-UPLOAD-009', 'Foto sin datos EXIF', this.test009);
        
        // 2.3 Progreso de Subida
        await this.runTest('TC-UPLOAD-010', 'Modal de progreso', this.test010);
        await this.runTest('TC-UPLOAD-011', 'Subida exitosa', this.test011);
        await this.runTest('TC-UPLOAD-012', 'Error en subida', this.test012);
        
        // 2.4 Formatos y Tamaños
        await this.runTest('TC-UPLOAD-013', 'Formatos soportados', this.test013);
        await this.runTest('TC-UPLOAD-014', 'Fotos grandes', this.test014);
        await this.runTest('TC-UPLOAD-015', 'Fotos pequeñas', this.test015);
        
        // Resumen
        this.printSummary();
    }

    async runTest(id, name, testFn) {
        console.log(`\n${'='.repeat(60)}`);
        console.log(`📝 ${id}: ${name}`);
        console.log('='.repeat(60));
        
        this.currentTest = id;
        
        try {
            await testFn();
            const result = await this.askResult();
            
            if (result === 'pass') {
                this.results.successful.push(id);
                this.results.completed++;
                console.log(`✅ ${id} PASÓ\n`);
            } else if (result === 'fail') {
                this.results.failed.push(id);
                this.results.completed++;
                const bug = await this.askBugDetails(id);
                if (bug) this.results.bugs.push(bug);
                console.log(`❌ ${id} FALLÓ\n`);
            } else {
                console.log(`⏭️  ${id} OMITIDO\n`);
            }
        } catch (error) {
            console.error(`❌ Error ejecutando ${id}:`, error);
            this.results.failed.push(id);
        }
    }

    async test001() {
        console.log('\n📋 Pasos:');
        console.log('1. Iniciar sesión en la aplicación');
        console.log('2. Hacer clic en el botón de subir (botón central con "+" en la barra inferior)');
        console.log('3. Observar qué sucede\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se muestra un modal con opciones?');
        console.log('- ¿Aparecen las opciones "Tomar Foto" y "Elegir de Galería"?');
        console.log('- ¿El modal tiene un botón de cancelar?');
        console.log('- ¿El diseño es claro y fácil de usar?');
    }

    async test002() {
        console.log('\n📋 Pasos:');
        console.log('1. Hacer clic en el botón de subir');
        console.log('2. Hacer clic en "Tomar Foto"');
        console.log('3. Observar qué sucede\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se abre la cámara del dispositivo?');
        console.log('- ¿Se puede capturar una foto?');
        console.log('- ¿Después de capturar, se muestra la foto?');
        console.log('- ¿Se puede confirmar o cancelar la foto capturada?');
        console.log('\n⚠️  Nota: En desktop, puede que no funcione la cámara. Esto es normal.');
    }

    async test003() {
        console.log('\n📋 Pasos:');
        console.log('1. Hacer clic en el botón de subir');
        console.log('2. Hacer clic en "Elegir de Galería"');
        console.log('3. Observar qué sucede\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se abre el selector de archivos del sistema?');
        console.log('- ¿Se pueden seleccionar múltiples fotos? (Ctrl/Cmd + clic)');
        console.log('- ¿Se muestran solo archivos de imagen?');
        console.log('- ¿Se puede cancelar la selección?');
    }

    async test004() {
        console.log('\n📋 Pasos:');
        console.log('1. Hacer clic en el botón de subir');
        console.log('2. Abrir el modal de selección');
        console.log('3. Hacer clic en "Cancelar" (o fuera del modal)');
        console.log('4. Observar qué sucede\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se cierra el modal?');
        console.log('- ¿No se procesa ninguna foto?');
        console.log('- ¿Se vuelve a la vista normal de la app?');
    }

    async test005() {
        console.log('\n📋 Pasos:');
        console.log('1. Hacer clic en botón de subir');
        console.log('2. Seleccionar "Elegir de Galería"');
        console.log('3. Seleccionar UNA foto');
        console.log('4. Observar el modal de confirmación');
        console.log('5. Hacer clic en "Confirmar y Cargar"');
        console.log('6. Observar el proceso\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se muestra la foto en el modal de confirmación?');
        console.log('- ¿Hay un botón para editar la foto antes de subir?');
        console.log('- ¿Se muestra el modal de progreso durante la subida?');
        console.log('- ¿La foto aparece en el timeline después de subir?');
        console.log('- ¿Se muestra mensaje de éxito?');
    }

    async test006() {
        console.log('\n📋 Pasos:');
        console.log('1. Hacer clic en botón de subir');
        console.log('2. Seleccionar "Elegir de Galería"');
        console.log('3. Seleccionar 3-5 fotos (usar Ctrl/Cmd + clic)');
        console.log('4. Observar el modal de confirmación');
        console.log('5. Verificar que todas aparecen');
        console.log('6. Hacer clic en "Confirmar y Cargar"\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Todas las fotos aparecen en el preview?');
        console.log('- ¿Se muestra un contador como "3 fotos seleccionadas"?');
        console.log('- ¿Se puede ver cada foto en miniatura?');
        console.log('- ¿Todas las fotos se suben correctamente?');
        console.log('- ¿Todas aparecen en el timeline?');
    }

    async test007() {
        console.log('\n📋 Pasos:');
        console.log('1. Seleccionar 5 fotos para subir');
        console.log('2. En el modal de confirmación, hacer clic en algunas fotos para deseleccionarlas');
        console.log('3. Observar el contador');
        console.log('4. Volver a seleccionar algunas');
        console.log('5. Hacer clic en "Confirmar y Cargar"\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se puede hacer clic en fotos para seleccionar/deseleccionar?');
        console.log('- ¿Hay un indicador visual de selección (check, borde, etc.)?');
        console.log('- ¿El contador se actualiza correctamente? (ej: "3 de 5 seleccionadas")');
        console.log('- ¿Solo se suben las fotos seleccionadas?');
        console.log('- ¿El botón "Seleccionar todo" funciona?');
    }

    async test008() {
        console.log('\n📋 Preparación: Necesitas una foto con datos EXIF (GPS y fecha)');
        console.log('📋 Pasos:');
        console.log('1. Seleccionar una foto que tenga datos EXIF (GPS y fecha)');
        console.log('2. Subirla');
        console.log('3. Después de subir, abrir la foto en el visualizador');
        console.log('4. Verificar información\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se extrae la fecha de la foto correctamente?');
        console.log('- ¿Se extraen las coordenadas GPS?');
        console.log('- ¿Se muestra la ubicación en el mapa?');
        console.log('- ¿La fecha aparece en el timeline?');
        console.log('- ¿La ubicación aparece en la información de la foto?');
        console.log('\n💡 Tip: Si no tienes fotos con EXIF, puedes usar herramientas online para agregar datos EXIF.');
    }

    async test009() {
        console.log('\n📋 Pasos:');
        console.log('1. Seleccionar una foto SIN datos EXIF (puede ser una foto descargada de internet o editada)');
        console.log('2. Subirla');
        console.log('3. Observar qué sucede\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se muestra un modal para ingresar ubicación manualmente?');
        console.log('- ¿Se puede buscar y seleccionar una ciudad?');
        console.log('- ¿Se usa la fecha actual como fallback?');
        console.log('- ¿La foto se sube correctamente aunque no tenga EXIF?');
    }

    async test010() {
        console.log('\n📋 Pasos:');
        console.log('1. Seleccionar 5-10 fotos para subir');
        console.log('2. Hacer clic en "Confirmar y Cargar"');
        console.log('3. Observar el modal de progreso\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se muestra un modal de progreso?');
        console.log('- ¿Hay una barra de progreso visual?');
        console.log('- ¿Se muestra un contador como "2 de 10 fotos"?');
        console.log('- ¿El progreso se actualiza en tiempo real?');
        console.log('- ¿Se muestran las fotos que se están subiendo?');
    }

    async test011() {
        console.log('\n📋 Pasos:');
        console.log('1. Subir 3 fotos');
        console.log('2. Esperar a que termine la subida');
        console.log('3. Observar el resultado\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se muestra mensaje de éxito?');
        console.log('- ¿Se cierra el modal de progreso automáticamente?');
        console.log('- ¿Las fotos aparecen inmediatamente en el timeline?');
        console.log('- ¿No hay errores en la consola?');
    }

    async test012() {
        console.log('\n📋 Pasos:');
        console.log('1. Abrir DevTools → Network tab');
        console.log('2. Configurar "Offline" o "Slow 3G" para simular problemas de red');
        console.log('3. Intentar subir una foto');
        console.log('4. Observar el comportamiento\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se muestra un mensaje de error claro?');
        console.log('- ¿Se guarda la foto localmente como fallback?');
        console.log('- ¿Se muestra un mensaje indicando que se guardó localmente?');
        console.log('- ¿Se puede reintentar la subida cuando vuelva la conexión?');
        console.log('- ¿La foto se sincroniza automáticamente cuando vuelve la conexión?');
        console.log('\n⚠️  Nota: Después del test, volver a poner "Online" en DevTools.');
    }

    async test013() {
        console.log('\n📋 Preparación: Preparar fotos en diferentes formatos:');
        console.log('  - JPG/JPEG');
        console.log('  - PNG');
        console.log('  - HEIC (si es posible, común en iPhone)');
        console.log('\n📋 Pasos:');
        console.log('1. Subir una foto JPG');
        console.log('2. Subir una foto PNG');
        console.log('3. Subir una foto HEIC (si está disponible)');
        console.log('4. Verificar cada una\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Todos los formatos se procesan correctamente?');
        console.log('- ¿Se mantiene la calidad de la imagen?');
        console.log('- ¿Se muestran correctamente en el timeline?');
        console.log('- ¿No hay errores en la consola?');
    }

    async test014() {
        console.log('\n📋 Preparación: Preparar una foto grande (10+ MB)');
        console.log('📋 Pasos:');
        console.log('1. Seleccionar una foto grande (10+ MB)');
        console.log('2. Intentar subirla');
        console.log('3. Observar el proceso\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se procesa la foto sin congelar la UI?');
        console.log('- ¿Se comprime automáticamente si es necesario?');
        console.log('- ¿Se sube correctamente?');
        console.log('- ¿La calidad sigue siendo aceptable después de la compresión?');
        console.log('- ¿El tiempo de subida es razonable?');
    }

    async test015() {
        console.log('\n📋 Pasos:');
        console.log('1. Seleccionar una foto pequeña (<100KB)');
        console.log('2. Subirla');
        console.log('3. Verificar visualización\n');
        
        console.log('✅ Verificaciones:');
        console.log('- ¿Se procesa correctamente?');
        console.log('- ¿Se muestra con buena calidad en el timeline?');
        console.log('- ¿Se puede ver bien en el visualizador?');
        console.log('- ¿No se distorsiona o pixeliza?');
    }

    async askResult() {
        return new Promise((resolve) => {
            const readline = require('readline').createInterface({
                input: process.stdin,
                output: process.stdout
            });
            
            readline.question('\n¿El test pasó? (p=pass, f=fail, s=skip): ', (answer) => {
                readline.close();
                if (answer.toLowerCase() === 'p') resolve('pass');
                else if (answer.toLowerCase() === 'f') resolve('fail');
                else resolve('skip');
            });
        });
    }

    async askBugDetails(testId) {
        return new Promise((resolve) => {
            const readline = require('readline').createInterface({
                input: process.stdin,
                output: process.stdout
            });
            
            readline.question('\n¿Quieres reportar un bug? (s/n): ', (answer) => {
                if (answer.toLowerCase() !== 's') {
                    readline.close();
                    resolve(null);
                    return;
                }
                
                const bug = {
                    test: testId,
                    description: '',
                    severity: '',
                    steps: [],
                    expected: '',
                    actual: ''
                };
                
                readline.question('Descripción del bug: ', (desc) => {
                    bug.description = desc;
                    readline.question('Severidad (Crítica/Alta/Media/Baja): ', (sev) => {
                        bug.severity = sev;
                        readline.question('Pasos para reproducir (separados por "|"): ', (steps) => {
                            bug.steps = steps.split('|').map(s => s.trim());
                            readline.question('Resultado esperado: ', (exp) => {
                                bug.expected = exp;
                                readline.question('Resultado actual: ', (act) => {
                                    bug.actual = act;
                                    readline.close();
                                    resolve(bug);
                                });
                            });
                        });
                    });
                });
            });
        });
    }

    async pause(message) {
        return new Promise((resolve) => {
            const readline = require('readline').createInterface({
                input: process.stdin,
                output: process.stdout
            });
            
            readline.question(message, () => {
                readline.close();
                resolve();
            });
        });
    }

    printSummary() {
        console.log('\n' + '='.repeat(60));
        console.log('📊 RESUMEN DE RESULTADOS');
        console.log('='.repeat(60));
        console.log(`\nTests Completados: ${this.results.completed} / ${this.results.total}`);
        console.log(`\n✅ Tests Exitosos: ${this.results.successful.length}`);
        this.results.successful.forEach(test => console.log(`  - ${test}`));
        
        console.log(`\n❌ Tests con Problemas: ${this.results.failed.length}`);
        this.results.failed.forEach(test => console.log(`  - ${test}`));
        
        if (this.results.bugs.length > 0) {
            console.log(`\n🐛 Bugs Encontrados: ${this.results.bugs.length}`);
            this.results.bugs.forEach((bug, index) => {
                console.log(`\n#### Bug #${index + 1}`);
                console.log(`- **Test:** ${bug.test}`);
                console.log(`- **Descripción:** ${bug.description}`);
                console.log(`- **Severidad:** ${bug.severity}`);
                console.log(`- **Pasos para reproducir:**`);
                bug.steps.forEach((step, i) => console.log(`  ${i + 1}. ${step}`));
                console.log(`- **Resultado esperado:** ${bug.expected}`);
                console.log(`- **Resultado actual:** ${bug.actual}`);
            });
        }
        
        console.log('\n' + '='.repeat(60));
    }

    generateReport() {
        const report = {
            date: new Date().toISOString(),
            results: this.results
        };
        
        const fs = require('fs');
        fs.writeFileSync('test-results.json', JSON.stringify(report, null, 2));
        console.log('\n📄 Reporte guardado en test-results.json');
    }
}

// Ejecutar si se llama directamente
if (require.main === module) {
    const runner = new UploadTestRunner();
    runner.runAllTests().then(() => {
        runner.generateReport();
        process.exit(0);
    }).catch(error => {
        console.error('Error ejecutando tests:', error);
        process.exit(1);
    });
}

module.exports = UploadTestRunner;

