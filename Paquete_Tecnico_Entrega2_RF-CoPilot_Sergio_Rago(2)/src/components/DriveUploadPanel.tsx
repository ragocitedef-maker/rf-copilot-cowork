import { useEffect, useState } from 'react';
import { type User } from 'firebase/auth';
import { CheckCircle2, CloudUpload, ExternalLink, LogOut, X } from 'lucide-react';
import { buildEntrega2ZipBlob } from '../utils/exportEntrega2Zip';
import { getAccessToken, googleSignIn, initAuth, logout } from '../utils/googleAuth';
import { type DriveUploadResult, uploadFileToGoogleDrive } from '../utils/googleDrive';
import { generateEntrega2Pdf } from '../utils/generateEntrega2Pdf';
import { generateSpecPdf } from '../utils/generatePdf';

const DEFAULT_E1_PDF = 'RF-CoPilot_Ingenieria_Agentica_Sergio_Rago.pdf';
const DEFAULT_E2_PDF = 'Informe_Entrega2_CoWork_Real_RF-CoPilot_Sergio_Rago.pdf';
const DEFAULT_E2_ZIP = 'Paquete_Tecnico_Entrega2_RF-CoPilot_Sergio_Rago.zip';

type DriveTargetMode = 'entrega2_full' | 'entrega2_pdf' | 'entrega2_zip' | 'entrega1_pdf';

interface DriveUploadPanelProps {
  activeMode?: 'entrega2' | 'entrega1';
}

export function DriveUploadPanel({ activeMode = 'entrega2' }: DriveUploadPanelProps) {
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [targetMode, setTargetMode] = useState<DriveTargetMode>(
    activeMode === 'entrega2' ? 'entrega2_full' : 'entrega1_pdf',
  );
  const [fileName, setFileName] = useState<string>(
    activeMode === 'entrega2' ? DEFAULT_E2_PDF : DEFAULT_E1_PDF,
  );
  const [zipName, setZipName] = useState<string>(DEFAULT_E2_ZIP);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadedFiles, setUploadedFiles] = useState<DriveUploadResult[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (activeMode === 'entrega2') {
      setTargetMode('entrega2_full');
      setFileName(DEFAULT_E2_PDF);
    } else {
      setTargetMode('entrega1_pdf');
      setFileName(DEFAULT_E1_PDF);
    }
  }, [activeMode]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser) => {
        setUser(signedInUser);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
      },
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setErrorMessage(null);
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo completar el inicio de sesión con Google.';
      setErrorMessage(msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    setErrorMessage(null);
    await logout();
    setUser(null);
    setNeedsAuth(true);
  };

  const handleRequestUpload = () => {
    setErrorMessage(null);
    const token = getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setErrorMessage('Iniciá sesión con Google para habilitar la subida a Google Drive.');
      return;
    }
    setShowConfirmModal(true);
  };

  const handleConfirmUpload = async () => {
    const token = getAccessToken();
    if (!token) {
      setShowConfirmModal(false);
      setNeedsAuth(true);
      setErrorMessage('La sesión expiró. Iniciá sesión con Google nuevamente.');
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);
    try {
      const results: DriveUploadResult[] = [];

      if (targetMode === 'entrega2_full' || targetMode === 'entrega2_pdf' || targetMode === 'entrega1_pdf') {
        const cleanPdfName = fileName.trim().endsWith('.pdf')
          ? fileName.trim()
          : `${fileName.trim() || 'RF-CoPilot_Sergio_Rago'}.pdf`;

        const pdfBuffer =
          targetMode === 'entrega1_pdf'
            ? await generateSpecPdf(true)
            : await generateEntrega2Pdf(true);
        if (!(pdfBuffer instanceof ArrayBuffer)) {
          throw new Error('No se pudo generar el búfer PDF.');
        }

        const uploadedPdf = await uploadFileToGoogleDrive(
          token,
          pdfBuffer,
          cleanPdfName,
          'application/pdf',
        );
        results.push(uploadedPdf);
      }

      if (targetMode === 'entrega2_full' || targetMode === 'entrega2_zip') {
        const cleanZipName = zipName.trim().endsWith('.zip')
          ? zipName.trim()
          : `${zipName.trim() || 'Paquete_Tecnico_Entrega2_RF-CoPilot_Sergio_Rago'}.zip`;
        const zipBlob = await buildEntrega2ZipBlob();
        const zipBuffer = await zipBlob.arrayBuffer();
        const uploadedZip = await uploadFileToGoogleDrive(
          token,
          zipBuffer,
          cleanZipName,
          'application/zip',
        );
        results.push(uploadedZip);
      }

      setUploadedFiles(results);
      setShowConfirmModal(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falló la subida a Google Drive.';
      setErrorMessage(msg);
      if (msg.includes('expiró')) {
        setNeedsAuth(true);
      }
      setShowConfirmModal(false);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <section
      aria-label="Exportación a Google Drive"
      className="no-print bg-white border border-slate-200 rounded-md p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Subir Entrega Completa a Google Drive (Informe PDF + Paquete .zip)
          </h2>
          <p className="text-xs text-slate-600">
            {needsAuth
              ? 'Conectá tu cuenta de Google para subir directamente el Informe Técnico (16 carillas) y el Paquete .zip de Entrega 2 a tu Google Drive.'
              : `Conectado como ${user?.email ?? 'usuario autenticado'} · Listo para subir: ${
                  targetMode === 'entrega2_full'
                    ? `${fileName} + ${zipName}`
                    : targetMode === 'entrega2_zip'
                      ? zipName
                      : fileName
                }`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {needsAuth ? (
            <button
              type="button"
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="inline-flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
                <path fill="none" d="M0 0h48v48H0z" />
              </svg>
              <span>{isLoggingIn ? 'Conectando...' : 'Sign in with Google'}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleRequestUpload}
                disabled={isUploading}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Subir Entrega a Google Drive</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Salir</span>
              </button>
            </>
          )}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-3 px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded"
        >
          <span className="font-semibold">Error: </span>
          {errorMessage}
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <div className="mt-3 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded space-y-2">
          {uploadedFiles.map((file) => (
            <div key={file.id} className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>
                  Archivo subido correctamente: <strong className="font-mono">{file.name}</strong>
                  {file.size ? (
                    <span className="text-emerald-700 ml-1.5 font-mono tabular-nums">
                      ({Math.round(Number(file.size) / 1024)} KB)
                    </span>
                  ) : null}
                </span>
              </div>
              {file.webViewLink && (
                <a
                  href={file.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Abrir en Google Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Dialog before mutating Google Drive */}
      {showConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-md p-6 shadow-lg space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="drive-confirm-title" className="text-base font-semibold text-slate-900">
                  Confirmar subida a Google Drive
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Se subirán los archivos seleccionados a tu unidad de Google Drive ({user?.email}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                aria-label="Cerrar confirmación"
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">Material a subir</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTargetMode('entrega2_full');
                    setFileName(DEFAULT_E2_PDF);
                    setZipName(DEFAULT_E2_ZIP);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                    targetMode === 'entrega2_full'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Entrega 2 (PDF + .zip)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetMode('entrega2_pdf');
                    setFileName(DEFAULT_E2_PDF);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                    targetMode === 'entrega2_pdf'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Solo PDF Entrega 2
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetMode('entrega2_zip');
                    setZipName(DEFAULT_E2_ZIP);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                    targetMode === 'entrega2_zip'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Solo Paquete .zip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetMode('entrega1_pdf');
                    setFileName(DEFAULT_E1_PDF);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                    targetMode === 'entrega1_pdf'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Informe Entrega 1
                </button>
              </div>
            </div>

            {targetMode !== 'entrega2_zip' && (
              <div className="space-y-1.5">
                <label htmlFor="drive-filename" className="block text-xs font-medium text-slate-700">
                  Nombre del archivo PDF en Google Drive
                </label>
                <input
                  id="drive-filename"
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-slate-900 bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            {(targetMode === 'entrega2_full' || targetMode === 'entrega2_zip') && (
              <div className="space-y-1.5">
                <label htmlFor="drive-zipname" className="block text-xs font-medium text-slate-700">
                  Nombre del Paquete .zip en Google Drive
                </label>
                <input
                  id="drive-zipname"
                  type="text"
                  value={zipName}
                  onChange={(e) => setZipName(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-slate-900 bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded p-3 space-y-1">
              <div>
                <span className="font-semibold text-slate-800">Contenido: </span>
                {targetMode === 'entrega1_pdf'
                  ? 'Documento completo Entrega 1 (Secciones 1 a 7 + QLoRA/GGUF + Ilustración del Dispositivo)'
                  : 'Informe Técnico Entrega 2 (16 carillas A4) y/o Paquete Técnico completo (PRUEBA_1..4, SKILL.md, FastMCP, prototipo web)'}
              </div>
              <div>
                <span className="font-semibold text-slate-800">Formato: </span>
                {targetMode === 'entrega2_full'
                  ? 'PDF Vectorial A4 + Archivo comprimido ZIP (Cero credenciales reales)'
                  : targetMode === 'entrega2_zip'
                    ? 'Archivo comprimido ZIP reproducible (Cero credenciales reales)'
                    : 'PDF Vectorial A4 con esquemas técnicos integrados'}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={isUploading}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmUpload}
                disabled={isUploading}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer disabled:opacity-60"
              >
                <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isUploading ? 'Subiendo...' : 'Confirmar subida'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
