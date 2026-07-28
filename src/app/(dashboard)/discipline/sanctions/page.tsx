"use client";

import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { disciplineService } from "@/services/discipline";
import { useAuthStore } from "@/store/auth.store";
import { 
  disciplineKeys, 
  useUpdateSanctionStatus,
  useCreateThreshold,
  useUpdateThreshold,
  useDeleteThreshold
} from "@/queries/discipline.query";
import { PageHeader } from "@/components/core/PageHeader";
import { SectionCard } from "@/components/core/SectionCard";
import { LoadingState } from "@/components/core/LoadingState";
import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { 
  Plus, 
  Edit3, 
  Trash2, 
  X, 
  CheckCircle2, 
  Sliders, 
  Info, 
  ShieldAlert,
  Loader2,
  Printer,
  FileText,
  Download
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ThresholdItem {
  id: number;
  minPoints: number;
  label?: string;
  actionRequired: string;
  description?: string;
}

export default function DisciplineSanctionsPage() {
  const { currentUser } = useAuthStore();
  const updateStatusMutation = useUpdateSanctionStatus();
  const createThresholdMutation = useCreateThreshold();
  const updateThresholdMutation = useUpdateThreshold();
  const deleteThresholdMutation = useDeleteThreshold();

  // Pagination state for sanctions log
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Print Kop Surat & SP Modal State
  const [printSanction, setPrintSanction] = useState<any | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<string>("Ganjil");
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>("2025/2026");
  const [letterDocType, setLetterDocType] = useState<string>("SURAT PERINGATAN (SP)");
  const [paperSize, setPaperSize] = useState<"F4" | "A4">("F4");

  // Query Student Incidents for Kop Surat Recap
  const { data: studentIncidentsData, isLoading: loadingStudentIncidents } = useQuery({
    queryKey: ["discipline-student-incidents", printSanction?.studentId],
    queryFn: async () => {
      if (!printSanction?.studentId) return [];
      const res = await disciplineService.getIncidents({ studentId: printSanction.studentId, limit: 100 });
      return res.data || res;
    },
    enabled: !!printSanction?.studentId,
  });

  const rawStudentIncidents = Array.isArray(studentIncidentsData) ? studentIncidentsData : studentIncidentsData?.data || [];

  const filteredStudentIncidents = useMemo(() => {
    if (!rawStudentIncidents.length) return [];
    return rawStudentIncidents.filter((inc: any) => {
      if (!inc.incidentDate) return true;
      const m = new Date(inc.incidentDate).getMonth() + 1; // 1-12
      if (selectedSemester === "Ganjil") {
        return m >= 7 && m <= 12;
      } else if (selectedSemester === "Genap") {
        return m >= 1 && m <= 6;
      }
      return true;
    });
  }, [rawStudentIncidents, selectedSemester]);

  const semesterPointsSum = useMemo(() => {
    return filteredStudentIncidents.reduce((sum: number, item: any) => sum + Number(item.demeritPoints || 5), 0);
  }, [filteredStudentIncidents]);

  // Direct PDF Download Handler
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);

  const handleDirectDownloadPDF = async () => {
    if (!printSanction) return;
    setDownloadingPdf(true);
    const toastId = toast.loading("Menyiapkan dan mengunduh file PDF...");

    let iframe: HTMLIFrameElement | null = null;

    try {
      const element = document.getElementById("printable-kop-surat-content");
      if (!element) throw new Error("Elemen dokumen tidak ditemukan");

      // Create isolated iframe positioned properly for html2canvas
      iframe = document.createElement("iframe");
      iframe.style.position = "absolute";
      iframe.style.left = "0px";
      iframe.style.top = "0px";
      iframe.style.width = paperSize === "F4" ? "215mm" : "210mm";
      iframe.style.height = "1200px";
      iframe.style.opacity = "0.01";
      iframe.style.pointerEvents = "none";
      iframe.style.zIndex = "-9999";
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentWindow?.document;
      if (!iframeDoc) throw new Error("Gagal membuat dokumen PDF");

      const clonedContent = element.cloneNode(true) as HTMLElement;

      iframeDoc.open();
      iframeDoc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style id="pdf-clean-style">
              body { margin: 0; padding: 15px; background: #ffffff; color: #000000; font-family: Arial, Helvetica, sans-serif; font-size: 11px; line-height: 1.4; }
              * { box-sizing: border-box; }
              img { max-width: 100%; height: auto; display: block; }
              table { width: 100%; border-collapse: collapse; text-align: left; margin-bottom: 8px; }
              th, td { padding: 4px 6px; vertical-align: top; }
              .text-center { text-align: center; }
              .text-right { text-align: right; }
              .font-bold { font-weight: bold; }
              .font-semibold { font-weight: 600; }
              .font-extrabold { font-weight: 800; }
              .uppercase { text-transform: uppercase; }
              .underline { text-decoration: underline; }
              .border-b { border-bottom: 1px solid #000000; }
              .border-b-2 { border-bottom: 2px solid #000000; }
              .border-b-\\[3px\\] { border-bottom: 3px solid #000000; }
              .border-y { border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; }
              .divide-y > tr + tr { border-top: 1px solid #e2e8f0; }
              .bg-slate-50 { background-color: #f8fafc; }
              .text-rose-700 { color: #be123c; }
              .text-blue-900 { color: #1e3a8a; }
              .text-slate-900 { color: #0f172a; }
              .text-slate-800 { color: #1e293b; }
              .text-slate-700 { color: #334155; }
              .text-slate-600 { color: #475569; }
              .text-slate-500 { color: #64748b; }
              .grid-cols-3 { display: table; width: 100%; table-layout: fixed; margin-top: 20px; text-align: center; }
              .grid-cols-3 > div { display: table-cell; width: 33.33%; vertical-align: top; }
              .w-1\\/3 { width: 33.333333%; }
              .vertical-top { vertical-align: top; }
              .h-16 { height: 64px; }
              .flex { display: flex; }
              .items-center { align-items: center; }
              .justify-between { justify-content: space-between; }
              .flex-1 { flex: 1 1 0%; }
              .mb-4 { margin-bottom: 12px; }
            </style>
          </head>
          <body>
            ${clonedContent.outerHTML}
          </body>
        </html>
      `);
      iframeDoc.close();

      // Inject html2pdf.js script inside iframe
      const script = iframeDoc.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = reject;
        iframeDoc.head.appendChild(script);
      });

      // Small delay for iframe images and script to initialize
      await new Promise((r) => setTimeout(r, 300));

      const safeStudentName = (printSanction.studentName || `Siswa_${printSanction.studentId}`).replace(/[^a-zA-Z0-9]/g, "_");
      const safeDocType = letterDocType.replace(/[^a-zA-Z0-9]/g, "_");
      const filename = `${safeDocType}_${safeStudentName}_${selectedSemester}.pdf`;

      const targetEl = iframeDoc.getElementById("printable-kop-surat-content") || iframeDoc.body;
      const pdfEngine = (iframe.contentWindow as any).html2pdf || (window as any).html2pdf;

      const opt = {
        margin: 8,
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          useCORS: true, 
          logging: false, 
          scrollX: 0, 
          scrollY: 0,
          onclone: (clonedDoc: any) => {
            const styles = clonedDoc.querySelectorAll("style");
            styles.forEach((s: any) => {
              if (s.id !== "pdf-clean-style" && s.textContent && (s.textContent.includes("lab(") || s.textContent.includes("oklch("))) {
                s.textContent = s.textContent.replace(/lab\([^)]+\)/g, "#000000").replace(/oklch\([^)]+\)/g, "#000000");
              }
            });
          }
        },
        jsPDF: { unit: 'mm', format: paperSize === 'F4' ? [215, 330] : 'a4', orientation: 'portrait' }
      };

      const pdfBlob = await pdfEngine().set(opt).from(targetEl).outputPdf('blob');
      
      const blobUrl = URL.createObjectURL(pdfBlob);
      const downloadLink = document.createElement("a");
      downloadLink.href = blobUrl;
      downloadLink.download = filename;
      downloadLink.style.display = "none";
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 10000);

      toast.success("File PDF berhasil langsung diunduh!", { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error("Gagal mengunduh otomatis. Membuka dialog cetak...", { id: toastId });
      handlePrint();
    } finally {
      setTimeout(() => {
        if (iframe && iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 2000);
      setDownloadingPdf(false);
    }
  };

  // Dedicated Clean Print Handler via Isolated Iframe
  const handlePrint = () => {
    const element = document.getElementById("printable-kop-surat-content");
    if (!element) {
      toast.error("Dokumen tidak ditemukan");
      return;
    }

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentWindow?.document;
    if (!iframeDoc) return;

    iframeDoc.open();
    iframeDoc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${letterDocType} - ${printSanction?.studentName || "Siswa"}</title>
          <style>
            @page {
              size: ${paperSize === "F4" ? "215mm 330mm" : "A4"};
              margin: 10mm 12mm;
            }
            body {
              margin: 0;
              padding: 0;
              background: #ffffff;
              color: #000000;
              font-family: Arial, Helvetica, sans-serif;
              font-size: 11px;
              line-height: 1.4;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            * { box-sizing: border-box; }
            img { max-width: 100%; height: auto; display: block; }
            table { width: 100%; border-collapse: collapse; text-align: left; margin-bottom: 10px; }
            th, td { padding: 4px 6px; vertical-align: top; }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
            .font-semibold { font-weight: 600; }
            .font-extrabold { font-weight: 800; }
            .uppercase { text-transform: uppercase; }
            .underline { text-decoration: underline; }
            .border-b { border-bottom: 1px solid #000000; }
            .border-b-2 { border-bottom: 2px solid #000000; }
            .border-b-\\[3px\\] { border-bottom: 3px solid #000000; }
            .border-y { border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; }
            .divide-y > tr + tr { border-top: 1px solid #e2e8f0; }
            .bg-slate-50 { background-color: #f8fafc; }
            .text-rose-700 { color: #be123c; }
            .text-blue-900 { color: #1e3a8a; }
            .text-slate-900 { color: #0f172a; }
            .text-slate-800 { color: #1e293b; }
            .text-slate-700 { color: #334155; }
            .text-slate-600 { color: #475569; }
            .text-slate-500 { color: #64748b; }
            .grid-cols-3 { display: table; width: 100%; table-layout: fixed; margin-top: 24px; text-align: center; }
            .grid-cols-3 > div { display: table-cell; width: 33.33%; vertical-align: top; }
            .w-1\\/3 { width: 33.333333%; }
            .vertical-top { vertical-align: top; }
            .h-16 { height: 64px; }
            .flex { display: flex; }
            .items-center { align-items: center; }
            .justify-between { justify-content: space-between; }
            .flex-1 { flex: 1 1 0%; }
            .mb-4 { margin-bottom: 12px; }
          </style>
        </head>
        <body>
          ${element.outerHTML}
        </body>
      </html>
    `);
    iframeDoc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1000);
    }, 300);
  };

  // State Modal Threshold
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingThreshold, setEditingThreshold] = useState<ThresholdItem | null>(null);
  const [formData, setFormData] = useState({
    minPoints: 25,
    label: "",
    actionRequired: "PEMBINAAN_BK",
    description: "",
  });

  // Query Thresholds
  const { data: thresholdsData, isLoading: loadingThresholds, refetch: refetchThresholds } = useQuery({
    queryKey: disciplineKeys.thresholds(),
    queryFn: async () => {
      const res = await disciplineService.getThresholds();
      return res.data || res;
    },
  });

  // Query Sanctions Log
  const { data: sanctionsData, isLoading: loadingSanctions, isError, refetch: refetchSanctions } = useQuery({
    queryKey: disciplineKeys.sanctions(),
    queryFn: async () => {
      const res = await disciplineService.getSanctions({ limit: 1000 });
      return res.data || res;
    },
  });

  const rawThresholds = Array.isArray(thresholdsData) ? thresholdsData : thresholdsData?.data || [];
  
  // Jika database belum ada data threshold, pakai default visual untuk display
  const defaultThresholdsFallback: ThresholdItem[] = [
    { id: 1, minPoints: 25, label: "Ambang 1 (SP-1)", actionRequired: "PEMBINAAN_BK", description: "Peringatan tertulis pertama dan konseling Tim BK." },
    { id: 2, minPoints: 50, label: "Ambang 2 (SP-2)", actionRequired: "PANGGILAN_ORANG_TUA", description: "Surat Peringatan kedua dan pemanggilan orang tua/wali." },
    { id: 3, minPoints: 75, label: "Ambang 3 (SP-3)", actionRequired: "SKORSING", description: "Skorsing sementara dan sidang pembinaan Kepala Sekolah." },
  ];

  const thresholds: ThresholdItem[] = rawThresholds.length > 0 ? rawThresholds : defaultThresholdsFallback;
  const sanctions = Array.isArray(sanctionsData) ? sanctionsData : sanctionsData?.data || [];

  // --- Pagination calculations ---
  const totalItems = sanctions.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const safePage = Math.min(Math.max(1, page), totalPages);

  const paginatedSanctions = sanctions.slice((safePage - 1) * pageSize, safePage * pageSize);

  // Handler Open Modal Create/Edit
  const openCreateModal = () => {
    setEditingThreshold(null);
    setFormData({
      minPoints: 25,
      label: "",
      actionRequired: "PEMBINAAN_BK",
      description: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: ThresholdItem) => {
    setEditingThreshold(item);
    setFormData({
      minPoints: item.minPoints,
      label: item.label || "",
      actionRequired: item.actionRequired || "PEMBINAAN_BK",
      description: item.description || "",
    });
    setIsModalOpen(true);
  };

  // Submit Threshold (Create / Update)
  const handleSubmitThreshold = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingThreshold) {
      updateThresholdMutation.mutate(
        { id: editingThreshold.id, data: formData },
        {
          onSuccess: () => {
            toast.success("Ambang batas sanksi berhasil diperbarui.");
            setIsModalOpen(false);
            refetchThresholds();
          },
          onError: () => toast.error("Gagal memperbarui ambang batas sanksi."),
        }
      );
    } else {
      createThresholdMutation.mutate(formData, {
        onSuccess: () => {
          toast.success("Ambang batas sanksi baru berhasil ditambahkan.");
          setIsModalOpen(false);
          refetchThresholds();
        },
        onError: () => toast.error("Gagal menambahkan ambang batas sanksi."),
      });
    }
  };

  // Delete Threshold
  const handleDeleteThreshold = (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus aturan ambang batas ini?")) return;
    deleteThresholdMutation.mutate(id, {
      onSuccess: () => {
        toast.success("Ambang batas sanksi berhasil dihapus.");
        refetchThresholds();
      },
      onError: () => toast.error("Gagal menghapus ambang batas sanksi."),
    });
  };

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Log Sanksi & Surat Peringatan (SP)"
        description="Pemantauan ambang batas demerit poin dan penerbitan sanksi otomatis untuk siswa berisiko."
      />

      {/* Threshold Rules Grid */}
      <SectionCard 
        title="Aturan Ambang Batas Sanksi Otomatis (Threshold Rules)"
        action={
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Ambang Batas
          </button>
        }
      >
        {loadingThresholds ? (
          <LoadingState message="Memuat aturan ambang batas..." rows={2} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {thresholds.map((t, idx) => {
              const borderColors = [
                "border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-300",
                "border-orange-500/30 bg-orange-500/5 text-orange-700 dark:text-orange-300",
                "border-rose-500/30 bg-rose-500/5 text-rose-700 dark:text-rose-300",
              ];
              const colorClass = borderColors[idx % borderColors.length];

              return (
                <div 
                  key={t.id || idx} 
                  className={cn("p-4 rounded-xl border relative group transition-all hover:shadow-sm", colorClass)}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {t.label || `Ambang ${idx + 1} (${t.actionRequired})`}
                    </span>
                    <span className="font-extrabold text-base">
                      {t.minPoints} Poin
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                    {t.description || `Pemicu sanksi otomatis (${t.actionRequired}) saat poin akumulasi mencapai ${t.minPoints}.`}
                  </p>
                  
                  {/* Actions for Threshold items if present in DB */}
                  {rawThresholds.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-gray-200/50 dark:border-gray-800/50 flex items-center justify-end gap-2 opacity-90 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEditModal(t)}
                        className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded transition-colors"
                        title="Edit Ambang Batas"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteThreshold(t.id)}
                        className="p-1 hover:bg-rose-500/20 text-rose-600 rounded transition-colors"
                        title="Hapus Ambang Batas"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* Explanation Banner regarding duplicated names */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 rounded-xl text-xs text-blue-800 dark:text-blue-300">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Mengapa seorang siswa dapat memiliki lebih dari satu baris sanksi?</p>
          <p className="mt-0.5 opacity-90">
            Sistem mencatat sanksi secara bertingkat berdasarkan ambang batas poin (25, 50, 75 poin). Setiap kali akumulasi poin siswa menembus tingkat ambang batas baru, sistem secara otomatis menerbitkan record sanksi khusus untuk tingkat tersebut. Kolom <strong>Tingkat Sanksi</strong> menunjukkan tahap penanganan yang sedang berjalan.
          </p>
        </div>
      </div>

      {/* Sanctions Log Table */}
      <SectionCard title="Log Sanksi Aktif Siswa">
        {loadingSanctions ? (
          <LoadingState message="Memuat log sanksi siswa..." rows={4} />
        ) : isError ? (
          <ErrorState onRetry={refetchSanctions} />
        ) : sanctions.length === 0 ? (
          <EmptyState
            title="Tidak Ada Sanksi Aktif"
            description="Belum ada siswa yang melewati ambang batas poin demerit."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 border-b border-border text-xs font-semibold text-muted-foreground uppercase">
                <tr>
                  <th className="px-4 py-3">Siswa</th>
                  <th className="px-4 py-3">Poin Akumulasi</th>
                  <th className="px-4 py-3">Tahap Sanksi (Triggered)</th>
                  <th className="px-4 py-3">Status Penanganan</th>
                  <th className="px-4 py-3 text-right">Aksi & Kop Surat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {paginatedSanctions.map((s: any) => (
                  <tr key={s.id} className="hover:bg-muted/40 transition-colors">
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {s.studentName || `Siswa #${s.studentId}`}
                      {s.studentNisn && (
                        <span className="block text-xs font-normal text-muted-foreground font-mono">
                          NISN: {s.studentNisn}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-rose-600 dark:text-rose-400">
                      {s.cumulativePoints || 0} Poin
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        <ShieldAlert className="w-3.5 h-3.5 text-indigo-500" />
                        {s.sanctionType || "Sanksi Demerit"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select 
                        className={cn(
                          "text-xs font-semibold px-2.5 py-1 rounded-lg border outline-none cursor-pointer transition-colors",
                          s.status === 'PENDING' && 'bg-amber-500/10 text-amber-600 border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300',
                          s.status === 'ACTIVE' && 'bg-blue-500/10 text-blue-600 border-blue-500/30 dark:bg-blue-950/40 dark:text-blue-300',
                          s.status === 'COMPLETED' && 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300',
                          s.status === 'REVOKED' && 'bg-gray-500/10 text-gray-600 border-gray-500/30 dark:bg-gray-800 dark:text-gray-400'
                        )}
                        value={s.status || "PENDING"}
                        onChange={(e) => {
                          const newStatus = e.target.value;
                          updateStatusMutation.mutate({ id: s.id, data: { status: newStatus } }, {
                            onSuccess: () => {
                              toast.success(`Status berhasil diubah menjadi ${newStatus}`);
                              refetchSanctions();
                            },
                            onError: () => {
                              toast.error("Gagal mengubah status sanksi");
                            }
                          });
                        }}
                        disabled={updateStatusMutation.isPending}
                      >
                        <option value="PENDING">PENDING (Menunggu)</option>
                        <option value="ACTIVE">ACTIVE (Sedang Berjalan)</option>
                        <option value="COMPLETED">COMPLETED (Selesai)</option>
                        <option value="REVOKED">REVOKED (Dibatalkan)</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setPrintSanction(s)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Cetak & Unduh (SP / Rekap)
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination Controls Footer */}
            <div className="px-4 py-3 bg-muted/30 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground mt-2">
              <div className="flex items-center gap-4">
                <span>
                  Menampilkan{" "}
                  <span className="font-semibold text-foreground">
                    {totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1}
                  </span>{" "}
                  –{" "}
                  <span className="font-semibold text-foreground">
                    {Math.min(safePage * pageSize, totalItems)}
                  </span>{" "}
                  dari <span className="font-semibold text-foreground">{totalItems}</span> log sanksi
                </span>
                <div className="flex items-center gap-1.5">
                  <span>Per halaman:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="bg-background border border-border rounded px-2 py-1 text-xs font-medium text-foreground focus:outline-none"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage(1)}
                  disabled={safePage === 1}
                  className="px-2 py-1 rounded bg-background border border-border text-foreground disabled:opacity-40 hover:bg-muted transition-all font-bold"
                >
                  «
                </button>
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="px-2.5 py-1 rounded bg-background border border-border text-foreground disabled:opacity-40 hover:bg-muted transition-all font-semibold"
                >
                  ‹ Prev
                </button>
                <span className="px-3 font-bold text-foreground">
                  {safePage} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="px-2.5 py-1 rounded bg-background border border-border text-foreground disabled:opacity-40 hover:bg-muted transition-all font-semibold"
                >
                  Next ›
                </button>
                <button
                  onClick={() => setPage(totalPages)}
                  disabled={safePage >= totalPages}
                  className="px-2 py-1 rounded bg-background border border-border text-foreground disabled:opacity-40 hover:bg-muted transition-all font-bold"
                >
                  »
                </button>
              </div>
            </div>
          </div>
        )}
      </SectionCard>

      {/* ===== MODAL MANAJEMEN THRESHOLD ===== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-slate-50 dark:bg-slate-800/50">
              <h3 className="text-base font-bold flex items-center gap-2 text-foreground">
                <Sliders className="w-5 h-5 text-indigo-600" />
                {editingThreshold ? "Edit Ambang Batas Sanksi" : "Tambah Ambang Batas Baru"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Modal */}
            <form onSubmit={handleSubmitThreshold} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Nama / Label Ambang Batas <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Ambang 1 (SP-1)"
                  value={formData.label}
                  onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-foreground"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Batas Minimal Poin Demerit <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={999}
                  placeholder="25"
                  value={formData.minPoints}
                  onChange={(e) => setFormData({ ...formData, minPoints: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-foreground"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Siswa yang mencapai akumulasi poin ini akan memicu sanksi otomatis.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Tindakan Sanksi / Tindak Lanjut <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: PEMBINAAN_BK, PANGGILAN_ORANG_TUA, SKORSING"
                  value={formData.actionRequired}
                  onChange={(e) => setFormData({ ...formData, actionRequired: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-foreground"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Deskripsi / Keterangan Penanganan
                </label>
                <textarea
                  rows={3}
                  placeholder="Deskripsi singkat mengenai tindakan yang wajib dilakukan..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-foreground resize-none"
                />
              </div>

              {/* Footer Modal */}
              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted text-foreground transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createThresholdMutation.isPending || updateThresholdMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 transition-colors flex items-center gap-1.5"
                >
                  {(createThresholdMutation.isPending || updateThresholdMutation.isPending) && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  {editingThreshold ? "Simpan Perubahan" : "Tambah Ambang Batas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== MODAL CETAK KOP SURAT & SP ===== */}
      {printSanction && (
        <>
          <style dangerouslySetInnerHTML={{ __html: `
            @page {
              size: ${paperSize === "F4" ? "215mm 330mm" : "A4"};
              margin: 10mm;
            }
            @media print {
              html, body {
                height: auto !important;
                overflow: visible !important;
                background: #ffffff !important;
                color: #000000 !important;
                margin: 0 !important;
                padding: 0 !important;
              }
              body > *:not(#print-modal-wrapper) {
                display: none !important;
              }
              .print\\:hidden {
                display: none !important;
              }
              #print-modal-wrapper {
                position: static !important;
                display: block !important;
                background: #ffffff !important;
                padding: 0 !important;
                margin: 0 !important;
                overflow: visible !important;
                height: auto !important;
                max-height: none !important;
                width: 100% !important;
                visibility: visible !important;
              }
              #print-modal-container {
                position: static !important;
                display: block !important;
                background: #ffffff !important;
                border: none !important;
                box-shadow: none !important;
                padding: 0 !important;
                margin: 0 !important;
                overflow: visible !important;
                height: auto !important;
                max-height: none !important;
                width: 100% !important;
                visibility: visible !important;
              }
              #print-modal-body {
                overflow: visible !important;
                padding: 0 !important;
                margin: 0 !important;
                background: #ffffff !important;
                height: auto !important;
                max-height: none !important;
                visibility: visible !important;
              }
              #printable-kop-surat-content {
                position: static !important;
                display: block !important;
                visibility: visible !important;
                width: 100% !important;
                max-width: 100% !important;
                margin: 0 !important;
                padding: 0 !important;
                box-shadow: none !important;
                border: none !important;
                background: #ffffff !important;
                color: #000000 !important;
              }
              #printable-kop-surat-content * {
                visibility: visible !important;
                color: #000000 !important;
              }
            }
          ` }} />
          <div id="print-modal-wrapper" className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 overflow-hidden print:p-0 print:bg-white print:static">
            <div id="print-modal-container" className="w-full max-w-5xl h-[92vh] flex flex-col bg-slate-900 rounded-2xl shadow-2xl overflow-hidden print:h-auto print:bg-white">
              
              {/* Header Modal & Filter Controls (hidden on print) */}
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-slate-900 text-white print:hidden">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-indigo-600/20 text-indigo-400">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Preview Kop Surat & Surat Peringatan</h3>
                    <p className="text-xs text-slate-400">Siswa: <span className="font-semibold text-indigo-300">{printSanction.studentName || `Siswa #${printSanction.studentId}`}</span></p>
                  </div>
                </div>

                {/* Filter controls */}
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-slate-400">Ukuran Kertas:</span>
                    <select
                      value={paperSize}
                      onChange={(e) => setPaperSize(e.target.value as "F4" | "A4")}
                      className="bg-slate-800 rounded-lg px-3 py-1.5 font-bold text-indigo-300 outline-none focus:ring-2 focus:ring-indigo-500 border-none cursor-pointer"
                    >
                      <option value="F4">F4 / Folio (215 x 330 mm)</option>
                      <option value="A4">A4 (210 x 297 mm)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-slate-400">Dokumen:</span>
                    <select
                      value={letterDocType}
                      onChange={(e) => setLetterDocType(e.target.value)}
                      className="bg-slate-800 rounded-lg px-3 py-1.5 font-medium text-white outline-none focus:ring-2 focus:ring-indigo-500 border-none"
                    >
                      <option value="SURAT PERINGATAN (SP)">SURAT PERINGATAN (SP)</option>
                      <option value="SURAT PEMBINAAN KEDISIPLINAN">SURAT PEMBINAAN KEDISIPLINAN</option>
                      <option value="REKAPITULASI POIN KEDISIPLINAN SISWA">REKAPITULASI POIN KEDISIPLINAN</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-slate-400">Semester:</span>
                    <select
                      value={selectedSemester}
                      onChange={(e) => setSelectedSemester(e.target.value)}
                      className="bg-slate-800 rounded-lg px-3 py-1.5 font-medium text-white outline-none focus:ring-2 focus:ring-indigo-500 border-none"
                    >
                      <option value="Ganjil">Semester 1 (Ganjil)</option>
                      <option value="Genap">Semester 2 (Genap)</option>
                      <option value="Semua">Semua Semester</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-slate-400">Tahun:</span>
                    <select
                      value={selectedAcademicYear}
                      onChange={(e) => setSelectedAcademicYear(e.target.value)}
                      className="bg-slate-800 rounded-lg px-3 py-1.5 font-medium text-white outline-none focus:ring-2 focus:ring-indigo-500 border-none"
                    >
                      <option value="2025/2026">2025 / 2026</option>
                      <option value="2024/2025">2024 / 2025</option>
                    </select>
                  </div>

                  <button
                    onClick={handleDirectDownloadPDF}
                    disabled={downloadingPdf}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-md transition-all flex items-center gap-1.5 ml-1 cursor-pointer disabled:opacity-50"
                  >
                    {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    Unduh PDF
                  </button>

                  <button
                    onClick={handlePrint}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Cetak / Print
                  </button>

                  <button
                    onClick={() => setPrintSanction(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                    title="Tutup"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal Body Container with Scrollbar */}
              <div id="print-modal-body" className="flex-1 overflow-y-auto bg-slate-100 dark:bg-slate-950 p-4 sm:p-8 print:p-0 print:overflow-visible print:bg-white">
                
                {/* Printable Kop Surat Document Paper Sheet */}
                <div 
                  id="printable-kop-surat-content" 
                  className={`bg-white text-slate-900 shadow-2xl rounded-xl p-6 sm:p-10 w-full ${
                    paperSize === "F4" ? "max-w-[215mm]" : "max-w-[210mm]"
                  } mx-auto font-sans text-xs leading-relaxed print:shadow-none print:p-0 print:m-0 print:rounded-none print:w-full print:min-h-0`}
                >
                  {/* Official Kop Surat Header (Identical to PrintHeader.tsx / Teaching Journals) */}
                  <div className="pb-1.5 mb-[2px]" style={{ borderBottom: "4px solid #000000" }}>
                    <div className="flex items-center justify-between">
                      {/* Left Logo (Yayasan Hang Tuah) */}
                      <div className="w-24 h-24 shrink-0 flex items-center justify-center">
                        <img src="/logo-hangtuah.png" alt="Logo Yayasan Hang Tuah" className="h-24 w-24 object-contain" style={{ width: "96px", height: "96px", objectFit: "contain" }} />
                      </div>

                      {/* School details */}
                      <div className="flex-1 text-center px-4 text-black">
                        <h2 className="text-[14px] font-bold tracking-wide uppercase leading-tight">YAYASAN HANG TUAH PENGURUS</h2>
                        <h2 className="text-[14px] font-bold tracking-wide uppercase leading-tight">DAERAH SURABAYA</h2>
                        <h1 className="text-xl sm:text-2xl font-black uppercase tracking-[0.12em] mt-1 mb-0.5 leading-none">
                          {currentUser?.schoolName || "SMP HANG TUAH 5 SIDOARJO"}
                        </h1>
                        <p className="text-xs font-semibold tracking-wide leading-tight">
                          Terakreditasi &ldquo; A &rdquo;
                        </p>
                        <p className="text-[11px] font-bold mt-1 leading-tight">
                          Perum TNI AL Blok B. 16 / 18 TELP. (031) 8060725, Sidoarjo 61721
                        </p>
                        <p className="text-[10px] font-bold mt-0.5 leading-tight" style={{ color: "#003399" }}>
                          Email : smpht5sda@gmail.com, website : www.smphangtuah5sidoarjo.sch.id
                        </p>
                      </div>

                      {/* Right Spacer */}
                      <div className="w-24 shrink-0" style={{ width: "96px" }} />
                    </div>
                  </div>
                  {/* Double line separator */}
                  <div className="mb-5" style={{ borderBottom: "1px solid #000000", marginTop: "2px" }} />

                  {/* Document Title */}
                  <div className="text-center mb-5">
                    <h2 className="text-base font-extrabold uppercase tracking-widest underline decoration-2 text-black">
                      {letterDocType}
                    </h2>
                    <p className="text-[11px] font-semibold text-slate-800 mt-1">
                      Nomor: SP/DISC/{new Date().getFullYear()}/{String(printSanction.id).padStart(4, "0")}
                    </p>
                  </div>

                  {/* Student Metadata Section - Clean Borderless Grid */}
                  <div className="mb-5 py-2 border-y border-slate-300">
                    <table className="w-full text-xs border-collapse">
                      <tbody>
                        <tr>
                          <td className="py-1 font-semibold text-slate-600 w-36">Nama Siswa</td>
                          <td className="py-1 font-bold text-slate-900">: {printSanction.studentName || `Siswa #${printSanction.studentId}`}</td>
                          <td className="py-1 font-semibold text-slate-600 w-36">Semester</td>
                          <td className="py-1 font-bold text-slate-900">: {selectedSemester} ({selectedAcademicYear})</td>
                        </tr>
                        <tr>
                          <td className="py-1 font-semibold text-slate-600">NISN / NIS</td>
                          <td className="py-1 font-medium text-slate-900">: {printSanction.studentNisn || "-"}</td>
                          <td className="py-1 font-semibold text-slate-600">Tingkat Sanksi</td>
                          <td className="py-1 font-bold text-rose-700">: {printSanction.sanctionType ? printSanction.sanctionType.replace(/_/g, " ") : "PEMBINAAN BK"}</td>
                        </tr>
                        <tr>
                          <td className="py-1 font-semibold text-slate-600">Kelas</td>
                          <td className="py-1 font-medium text-slate-900">
                            : {printSanction.className || printSanction.studentClassName || printSanction.class?.name || (filteredStudentIncidents[0]?.className || filteredStudentIncidents[0]?.class?.name || "-")}
                          </td>
                          <td className="py-1 font-semibold text-slate-600">Tanggal Diterbitkan</td>
                          <td className="py-1 font-medium text-slate-900">
                            : {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Incidents Detail Section - Borderless Clean Table */}
                  <div className="mb-5">
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-2 text-slate-800 pb-1 border-b border-slate-200">
                      Rincian Catatan Pelanggaran Kedisiplinan Siswa ({selectedSemester})
                    </h4>

                    {loadingStudentIncidents ? (
                      <p className="text-slate-500 italic py-3 text-center">Memuat rincian insiden siswa...</p>
                    ) : filteredStudentIncidents.length === 0 ? (
                      <p className="text-slate-500 italic py-2 text-center">
                        Tidak ada catatan insiden pelanggaran untuk semester {selectedSemester}.
                      </p>
                    ) : (
                      <table className="w-full text-left text-[11px] border-collapse">
                        <thead className="border-b border-black font-bold uppercase text-slate-800">
                          <tr>
                            <th className="py-1.5 px-2 text-center w-8">No</th>
                            <th className="py-1.5 px-2 w-28">Tanggal</th>
                            <th className="py-1.5 px-2">Pelanggaran / Catatan Aturan</th>
                            <th className="py-1.5 px-2 w-32">Lokasi</th>
                            <th className="py-1.5 px-2 text-center w-24">Demerit</th>
                            <th className="py-1.5 px-2 w-24">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredStudentIncidents.map((inc: any, idx: number) => (
                            <tr key={inc.id || idx}>
                              <td className="py-1.5 px-2 text-center font-medium">{idx + 1}</td>
                              <td className="py-1.5 px-2 text-slate-700 font-mono">
                                {inc.incidentDate ? new Date(inc.incidentDate).toLocaleDateString("id-ID") : "-"}
                              </td>
                              <td className="py-1.5 px-2 font-semibold text-slate-800">
                                {inc.typeName || inc.description || "Pelanggaran Tata Tertib"}
                                {inc.description && <span className="block text-[10px] font-normal text-slate-600 mt-0.5">{inc.description}</span>}
                              </td>
                              <td className="py-1.5 px-2 text-slate-600">
                                {inc.location || "Lingkungan Sekolah"}
                              </td>
                              <td className="py-1.5 px-2 text-center font-bold text-rose-700">
                                +{inc.demeritPoints || 5} Poin
                              </td>
                              <td className="py-1.5 px-2 text-slate-700 font-medium">
                                {inc.status || "VERIFIED"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="border-t border-black font-bold">
                          <tr>
                            <td colSpan={4} className="py-2 px-2 text-right">
                              Total Poin Demerit Semester Ini:
                            </td>
                            <td className="py-2 px-2 text-center text-rose-700 text-xs">
                              {semesterPointsSum} Poin
                            </td>
                            <td className="py-2 px-2" />
                          </tr>
                        </tfoot>
                      </table>
                    )}
                  </div>

                  {/* Point Accumulation & Guidance Note - Clean Borderless Callout */}
                  <div className="py-2.5 px-3.5 bg-slate-50 rounded-lg mb-6 print:bg-transparent">
                    <div className="flex items-center justify-between font-bold text-slate-900 border-b border-slate-200 pb-1 mb-1">
                      <span>TOTAL AKUMULASI POIN KEDISIPLINAN KESELURUHAN:</span>
                      <span className="text-sm text-rose-700 font-extrabold">{printSanction.cumulativePoints || 0} POIN</span>
                    </div>
                    <p className="text-[11px] text-slate-700 print:text-black leading-relaxed">
                      <strong>Catatan Pembinaan Tim BK:</strong> Siswa yang bersangkutan telah menembus batas ambang poin 
                      sanksi (<strong>{printSanction.sanctionType ? printSanction.sanctionType.replace(/_/g, " ") : "PEMBINAAN BK"}</strong>). Diharapkan Orang Tua/Wali Siswa 
                      dapat bekerja sama mendampingi pembinaan kedisiplinan siswa di rumah serta menghadiri sesi konseling di sekolah.
                    </p>
                  </div>

                  {/* Official 3-Column Signature Footer (Proportional Table Format) */}
                  <table className="w-full text-center text-[11px] text-slate-900 font-sans mt-8 print:mt-8 border-collapse">
                    <tbody>
                      <tr>
                        <td className="w-1/3 vertical-top px-2">
                          <p className="font-semibold text-slate-800">Mengetahui,</p>
                          <p className="font-semibold text-slate-900">Orang Tua / Wali Siswa,</p>
                          <div className="h-16" />
                          <p className="font-bold underline text-slate-900">( .................................................... )</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">Nama Terang & Tanda Tangan</p>
                        </td>

                        <td className="w-1/3 vertical-top px-2">
                          <p className="font-semibold text-slate-800">Mengetahui,</p>
                          <p className="font-semibold text-slate-900">Guru BK / Pembina Disiplin,</p>
                          <div className="h-16" />
                          <p className="font-bold underline text-slate-900">( .................................................... )</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">NIP / NUPTK</p>
                        </td>

                        <td className="w-1/3 vertical-top px-2">
                          <p className="font-semibold text-slate-800">
                            Sidoarjo, {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                          </p>
                          <p className="font-semibold text-slate-900">Kepala Sekolah,</p>
                          <div className="h-16" />
                          <p className="font-bold underline text-slate-900">Sumarno, S.Pd., M.M.</p>
                          <p className="text-[10px] text-slate-600 mt-0.5">NIP. 197408152005011003</p>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                </div>
              </div>

            </div>
          </div>
        </>
      )}
    </div>
  );
}
