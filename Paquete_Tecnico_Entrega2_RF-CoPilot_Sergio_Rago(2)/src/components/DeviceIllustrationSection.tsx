import { useState } from 'react';
import { Cpu } from 'lucide-react';

export const DEVICE_ILLUSTRATION_URL = '/src/assets/images/rf_rack_citedef_real_1797118492255.jpg';

export function DeviceIllustrationSection() {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="anexo-ilustracion"
      className="bg-white border border-slate-200 rounded-md p-8 md:p-12 space-y-6 print-flat print-break-before"
    >
      <header className="border-b border-slate-200 pb-4">
        <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
          Anexo Técnico · Arquitectura Física Integrada
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mt-1">
          Ilustración del Dispositivo Final (Entrada de Datos + FPGA + Placas Analog Devices + Chasis 3D)
        </h2>
      </header>

      <p className="text-sm md:text-base text-slate-700 leading-relaxed">
        Representación conceptual del conjunto hardware asistido por <strong>RF-CoPilot</strong> en el Laboratorio de Comunicaciones y Telemetría de CITEDEF. El flujo físico completo parte desde la <strong>entrada de datos de información a transmitir</strong> (puerto frontal USB/UART y entrada banda base BNC hacia los headers de la FPGA), donde la <strong>FPGA Digilent (Nexys 2 / Spartan-3E)</strong> procesa el flujo binario, mapea las constelaciones y formatea las palabras de 10 bits para transferirlas por bus plano al <strong>DAC dual AD9761</strong>, acoplándose mediante puentes coaxiales SMA al <strong>sintetizador PLL/VCO ADF4360-1</strong> y al <strong>modulador en cuadratura AD8349</strong> dentro del chasis modular impreso en 3D.
      </p>

      <figure className="space-y-3 print-avoid-break">
        {!imgError ? (
          <div className="border border-slate-200 rounded-md overflow-hidden bg-slate-100">
            <img
              src={DEVICE_ILLUSTRATION_URL}
              alt="Fotografía conceptual del demostrador RF-CoPilot: entrada de datos de información USB/BNC en el frente izquierdo hacia la placa FPGA, bus plano hacia tres placas de evaluación Analog Devices (AD9761, ADF4360-1 y AD8349) y salidas coaxiales SMA dentro de un gabinete impreso en 3D"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-auto object-cover block"
            />
          </div>
        ) : (
          <div className="border border-slate-200 rounded-md bg-slate-100 p-12 flex flex-col items-center justify-center text-center gap-3">
            <Cpu className="w-10 h-10 text-slate-400" aria-hidden="true" />
            <div className="text-sm font-semibold text-slate-700">
              Demostrador RF-CoPilot (Entrada de Datos + Nexys 2 + AD9761 + ADF4360-1 + AD8349)
            </div>
            <div className="text-xs text-slate-500">
              Chasis modular impreso en 3D con entrada de datos frontal y salidas RF/LO SMA
            </div>
          </div>
        )}
        <figcaption className="text-xs text-slate-500 leading-relaxed">
          <strong>Fig. 2 —</strong> Render conceptual de banco del demostrador modular asistido por RF-CoPilot: entrada de datos de información a transmitir (izquierda, puertos USB/BNC hacia FPGA), procesamiento y formateo I/Q en FPGA, transferencia por bus paralelo a tres placas de evaluación Analog Devices independientes (AD9761, ADF4360-1 y AD8349) y salidas RF por conectores SMA frontales sobre chasis impreso en 3D.
        </figcaption>
      </figure>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-200 pt-5 text-xs text-slate-700 print-avoid-break">
        <div>
          <div className="font-semibold text-slate-900 mb-1">1. Entrada de Datos y Procesamiento FPGA</div>
          <p className="leading-relaxed">
            Recepción del flujo binario de información a transmitir (USB/UART y banda base BNC) en la FPGA (<span className="font-mono">Nexys 2 Spartan-3E</span>), mapeo BPSK/QPSK/8-PSK/16-QAM, conformado y formateo de bus multiplexado con <span className="font-mono">IQWR/IQRESET</span> hacia el DAC.
          </p>
        </div>
        <div>
          <div className="font-semibold text-slate-900 mb-1">2. Etapa Mixta y RF Analog Devices</div>
          <p className="leading-relaxed">
            Conversión D/A dual de 10 bits (<span className="font-mono">AD9761</span>), oscilador local sintetizado vía SPI (<span className="font-mono">ADF4360-1</span>) y modulación directa en cuadratura (<span className="font-mono">AD8349</span>) enlazadas por jumpers coaxiales hacia conectores SMA frontales.
          </p>
        </div>
        <div>
          <div className="font-semibold text-slate-900 mb-1">3. Chasis Modular Impreso 3D</div>
          <p className="leading-relaxed">
            Gabinete con panel frontal de entradas de datos y salidas RF, separadores de bronce y ventilación pasiva para ensayos repetibles en banco de laboratorio de CITEDEF.
          </p>
        </div>
      </div>
    </section>
  );
}
