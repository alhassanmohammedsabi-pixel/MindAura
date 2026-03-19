
import React, { useState, useRef } from 'react';
import { CVData } from '../types';
import { generateCVSummary, optimizeExperience } from '../services/gemini';

const CVBuilder: React.FC = () => {
  const [cv, setCv] = useState<CVData & { role: string }>({
    fullName: '',
    role: '',
    email: '',
    phone: '',
    address: '',
    summary: '',
    passportPhotoUrl: undefined,
    experience: [{ company: '', role: '', period: '', desc: '' }],
    education: [{ school: '', degree: '', startYear: '', endYear: '', qualification: '' }],
    skills: [],
    hobbies: '',
    references: [{ name: '', relationship: '', contact: '' }],
    signatureUrl: undefined
  });

  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [polishingIndex, setPolishingIndex] = useState<number | null>(null);
  const [signaturePreview, setSignaturePreview] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [showFullPreview, setShowFullPreview] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const updateCv = (field: string, value: any) => {
    setCv(prev => ({ ...prev, [field]: value }));
  };

  const updateExperience = (index: number, field: string, value: string) => {
    const newExp = [...cv.experience];
    newExp[index] = { ...newExp[index], [field]: value };
    updateCv('experience', newExp);
  };

  const updateEducation = (index: number, field: string, value: string) => {
    const newEdu = [...cv.education];
    newEdu[index] = { ...newEdu[index], [field]: value };
    updateCv('education', newEdu);
  };

  const updateReference = (index: number, field: string, value: string) => {
    const newRef = [...cv.references];
    newRef[index] = { ...newRef[index], [field]: value };
    updateCv('references', newRef);
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setSignaturePreview(result);
        updateCv('signatureUrl', result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setPhotoPreview(result);
        updateCv('passportPhotoUrl', result);
      };
      reader.readAsDataURL(file);
    }
  };

  const addExperience = () => {
    updateCv('experience', [...cv.experience, { company: '', role: '', period: '', desc: '' }]);
  };

  const addEducation = () => {
    updateCv('education', [...cv.education, { school: '', degree: '', startYear: '', endYear: '', qualification: '' }]);
  };

  const addReference = () => {
    updateCv('references', [...cv.references, { name: '', relationship: '', contact: '' }]);
  };

  const handleSmartSummary = async () => {
    if (!cv.role && cv.experience[0].role === '') {
      alert("Please enter your current role or experience first.");
      return;
    }
    setIsGeneratingSummary(true);
    try {
      const expString = cv.experience.map(e => `${e.role} at ${e.company}`).join(', ');
      const summary = await generateCVSummary(cv.role || cv.experience[0].role, expString, "");
      if (summary) updateCv('summary', summary);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleAIPolish = async (index: number) => {
    const text = cv.experience[index].desc;
    if (!text || text.length < 10) return;
    
    setPolishingIndex(index);
    try {
      const polished = await optimizeExperience(text);
      if (polished) updateExperience(index, 'desc', polished);
    } catch (err) {
      console.error(err);
    } finally {
      setPolishingIndex(null);
    }
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>${cv.fullName || 'CV'}_AuraMind</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <style>
              @media print {
                body { margin: 0; padding: 0; }
                .no-print { display: none; }
              }
              body { font-family: serif; }
            </style>
          </head>
          <body class="bg-white">
            <div class="p-8">
              ${printContent.innerHTML}
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);
    }
  };

  // Preview Component
  const CVDocument = () => (
    <div className="bg-white shadow-2xl w-full max-w-[800px] mx-auto min-h-[1050px] p-12 flex flex-col font-serif text-slate-800" id="cv-print-area">
      <div className="border-b-2 border-slate-900 pb-6 mb-8 flex justify-between items-start">
        <div className="flex-1">
          <h1 className="text-4xl font-bold uppercase tracking-tight mb-2">{cv.fullName || 'Full Name'}</h1>
          <p className="text-xl text-slate-600 font-medium">{cv.role || 'Professional Title'}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-1 mt-4 text-sm font-sans text-slate-500">
            {cv.email && <span>Email: {cv.email}</span>}
            {cv.phone && <span>Phone: {cv.phone}</span>}
            {cv.address && <span>{cv.address}</span>}
          </div>
        </div>
        {photoPreview && (
          <div className="ml-8 w-32 h-40 border-2 border-slate-100 p-1 bg-white shadow-sm overflow-hidden flex-shrink-0">
            <img src={photoPreview} alt="Passport Photo" className="w-full h-full object-cover" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-12 gap-8 flex-1">
        <div className="col-span-12">
          {cv.summary && (
            <section className="mb-8">
              <h2 className="text-lg font-bold uppercase border-b border-slate-200 mb-3 tracking-widest text-slate-900">Summary</h2>
              <p className="text-sm leading-relaxed text-slate-700 italic">{cv.summary}</p>
            </section>
          )}

          <section className="mb-8">
            <h2 className="text-lg font-bold uppercase border-b border-slate-200 mb-4 tracking-widest text-slate-900">Professional Experience</h2>
            {cv.experience.map((exp, i) => (
              <div key={i} className="mb-6">
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-bold text-base">{exp.role || 'Job Title'}</h3>
                  <span className="text-sm text-slate-500 italic">{exp.period || 'Dates'}</span>
                </div>
                <p className="text-sm font-semibold text-slate-600 mb-2 uppercase tracking-wide">{exp.company || 'Company Name'}</p>
                <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line pl-4 border-l-2 border-slate-100">
                  {exp.desc || 'Responsibilities and key accomplishments...'}
                </div>
              </div>
            ))}
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-bold uppercase border-b border-slate-200 mb-4 tracking-widest text-slate-900">Educational Background</h2>
            {cv.education.map((edu, i) => (
              <div key={i} className="mb-4">
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-bold text-base">{edu.school || 'Institution Name'}</h3>
                  <span className="text-sm text-slate-500 italic">{edu.startYear || 'N/A'} - {edu.endYear || 'N/A'}</span>
                </div>
                <p className="text-sm text-slate-700 font-semibold">{edu.degree || 'Degree/Program'}</p>
                {edu.qualification && (
                  <p className="text-sm text-slate-600 italic">Qualification Obtained: {edu.qualification}</p>
                )}
              </div>
            ))}
          </section>

          {cv.hobbies && (
            <section className="mb-8">
              <h2 className="text-lg font-bold uppercase border-b border-slate-200 mb-3 tracking-widest text-slate-900">Hobbies</h2>
              <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">{cv.hobbies}</p>
            </section>
          )}

          <section className="mb-8">
            <h2 className="text-lg font-bold uppercase border-b border-slate-200 mb-4 tracking-widest text-slate-900">References</h2>
            <div className="grid grid-cols-2 gap-6">
              {cv.references.map((ref, i) => (
                <div key={i} className="text-sm">
                  <p className="font-bold text-slate-900">{ref.name || 'Reference Name'}</p>
                  <p className="text-slate-600 italic">{ref.relationship || 'Relationship'}</p>
                  <p className="text-slate-500 whitespace-pre-line">{ref.contact || 'Contact Details'}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-auto pt-12 border-t border-slate-100 flex justify-between items-end">
             <div>
                <p className="text-xs text-slate-400 font-sans uppercase tracking-widest mb-1">Signed</p>
                <div className="h-16 w-48 flex items-center justify-center">
                  {signaturePreview ? (
                    <img src={signaturePreview} alt="Signature" className="max-h-full grayscale contrast-125" />
                  ) : (
                    <div className="w-full h-px bg-slate-200"></div>
                  )}
                </div>
             </div>
             <p className="text-xs text-slate-300 font-sans">Generated by AuraMind AI Expert</p>
          </section>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Professional CV Expert</h2>
          <p className="text-slate-500">Real-time design & AI optimization for high-impact presence.</p>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={() => setShowFullPreview(!showFullPreview)}
            className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium"
          >
            {showFullPreview ? 'Back to Editor' : 'Full Preview'}
          </button>
          <button 
            onClick={handlePrint}
            className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 transition-all flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            Export to PDF
          </button>
        </div>
      </div>

      {showFullPreview ? (
        <div className="bg-slate-100 p-8 rounded-3xl min-h-screen">
          <div ref={printRef}>
            <CVDocument />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
          {/* Editor Side */}
          <div className="space-y-6">
            <section className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
                <span className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center mr-3 text-sm">01</span>
                Personal Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Full Name</label>
                  <input 
                    type="text" 
                    value={cv.fullName}
                    onChange={(e) => updateCv('fullName', e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Target Role</label>
                  <input 
                    type="text" 
                    value={cv.role}
                    onChange={(e) => updateCv('role', e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="e.g. Senior Software Architect"
                  />
                </div>
                <input 
                  type="email" 
                  value={cv.email}
                  placeholder="Email"
                  onChange={(e) => updateCv('email', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                />
                <input 
                  type="tel" 
                  value={cv.phone}
                  placeholder="Phone"
                  onChange={(e) => updateCv('phone', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                />
                <div className="col-span-1 md:col-span-2">
                   <input 
                    type="text" 
                    value={cv.address}
                    placeholder="Physical Address"
                    onChange={(e) => updateCv('address', e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-50">
                <h4 className="text-sm font-bold text-slate-800 mb-4">Passport Photo (Optional)</h4>
                <div 
                  onClick={() => photoInputRef.current?.click()}
                  className={`relative w-32 h-32 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all ${
                    photoPreview ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {photoPreview ? (
                    <>
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="text-white text-xs font-bold">Change</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-2">
                      <svg className="w-6 h-6 text-slate-400 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Upload Photo</span>
                    </div>
                  )}
                  <input type="file" ref={photoInputRef} onChange={handlePhotoUpload} className="hidden" accept="image/*" />
                </div>
              </div>
            </section>

            <section className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="font-bold">Executive Summary</h3>
                 <button 
                  onClick={handleSmartSummary}
                  disabled={isGeneratingSummary}
                  className="px-3 py-1.5 bg-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-500 flex items-center gap-2 disabled:opacity-50"
                 >
                   {isGeneratingSummary ? (
                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                   ) : '✨ Generate AI Summary'}
                 </button>
              </div>
              <textarea 
                rows={4} 
                value={cv.summary}
                onChange={(e) => updateCv('summary', e.target.value)}
                placeholder="Let AI help you write a professional summary..." 
                className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-slate-200 outline-none focus:border-indigo-500 transition-all"
              />
            </section>

            <section className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center">
                  <span className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center mr-3 text-sm">02</span>
                  Professional Experience
                </h3>
                <button 
                  onClick={addExperience}
                  className="text-indigo-600 text-sm font-bold hover:underline"
                >
                  + Add Role
                </button>
              </div>
              {cv.experience.map((exp, idx) => (
                <div key={idx} className="space-y-4 mb-10 last:mb-0 border-l-2 border-slate-100 pl-6 ml-4 relative">
                  <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-slate-100 border-4 border-white"></div>
                  <div className="grid grid-cols-2 gap-4">
                    <input 
                      type="text" 
                      placeholder="Company" 
                      value={exp.company}
                      onChange={(e) => updateExperience(idx, 'company', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" 
                    />
                    <input 
                      type="text" 
                      placeholder="Period" 
                      value={exp.period}
                      onChange={(e) => updateExperience(idx, 'period', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" 
                    />
                  </div>
                  <input 
                    type="text" 
                    placeholder="Role Title" 
                    value={exp.role}
                    onChange={(e) => updateExperience(idx, 'role', e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" 
                  />
                  <div className="relative group">
                    <textarea 
                      rows={3} 
                      value={exp.desc}
                      onChange={(e) => updateExperience(idx, 'desc', e.target.value)}
                      placeholder="Describe your achievements..." 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                    ></textarea>
                    <button 
                      onClick={() => handleAIPolish(idx)}
                      disabled={polishingIndex === idx}
                      className="absolute bottom-2 right-2 p-2 bg-white shadow-sm border border-slate-100 rounded-lg text-indigo-600 text-xs font-bold hover:bg-slate-50 opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1"
                    >
                      {polishingIndex === idx ? (
                        <div className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                      ) : '✨ AI Polish'}
                    </button>
                  </div>
                </div>
              ))}
            </section>

            <section className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center">
                  <span className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center mr-3 text-sm">03</span>
                  Educational Background
                </h3>
                <button 
                  onClick={addEducation}
                  className="text-indigo-600 text-sm font-bold hover:underline"
                >
                  + Add Education
                </button>
              </div>
              {cv.education.map((edu, idx) => (
                <div key={idx} className="space-y-4 mb-10 last:mb-0 border-l-2 border-slate-100 pl-6 ml-4 relative">
                  <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-slate-100 border-4 border-white"></div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <input 
                        type="text" 
                        placeholder="Institution/School Name" 
                        value={edu.school}
                        onChange={(e) => updateEducation(idx, 'school', e.target.value)}
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" 
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        type="text" 
                        placeholder="Start Year" 
                        value={edu.startYear}
                        onChange={(e) => updateEducation(idx, 'startYear', e.target.value)}
                        className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm" 
                      />
                      <input 
                        type="text" 
                        placeholder="End Year" 
                        value={edu.endYear}
                        onChange={(e) => updateEducation(idx, 'endYear', e.target.value)}
                        className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm" 
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      type="text" 
                      placeholder="Degree/Certificate" 
                      value={edu.degree}
                      onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" 
                    />
                    <input 
                      type="text" 
                      placeholder="Qualifications Obtained" 
                      value={edu.qualification}
                      onChange={(e) => updateEducation(idx, 'qualification', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" 
                    />
                  </div>
                </div>
              ))}
            </section>

            <section className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
                <span className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center mr-3 text-sm">04</span>
                Hobbies & Interests
              </h3>
              <textarea 
                rows={3} 
                value={cv.hobbies}
                onChange={(e) => updateCv('hobbies', e.target.value)}
                placeholder="e.g. Photography, Travelling, Playing Piano..." 
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
              />
            </section>

            <section className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center">
                  <span className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center mr-3 text-sm">05</span>
                  References
                </h3>
                <button 
                  onClick={addReference}
                  className="text-indigo-600 text-sm font-bold hover:underline"
                >
                  + Add Reference
                </button>
              </div>
              {cv.references.map((ref, idx) => (
                <div key={idx} className="space-y-4 mb-6 last:mb-0 border-l-2 border-slate-100 pl-6 ml-4 relative">
                  <div className="grid grid-cols-2 gap-4">
                    <input 
                      type="text" 
                      placeholder="Name" 
                      value={ref.name}
                      onChange={(e) => updateReference(idx, 'name', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" 
                    />
                    <input 
                      type="text" 
                      placeholder="Relationship" 
                      value={ref.relationship}
                      onChange={(e) => updateReference(idx, 'relationship', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" 
                    />
                  </div>
                  <textarea 
                    rows={2} 
                    placeholder="Contact Details (Email/Phone)" 
                    value={ref.contact}
                    onChange={(e) => updateReference(idx, 'contact', e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
              ))}
            </section>

            <section className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
                <span className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center mr-3 text-sm">06</span>
                Digital Signature
              </h3>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all ${
                  signaturePreview ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:border-indigo-400'
                }`}
              >
                {signaturePreview ? (
                  <div className="text-center">
                    <img src={signaturePreview} alt="Signature Preview" className="max-h-24 mx-auto mb-4 grayscale contrast-125 mix-blend-multiply" />
                    <button className="text-xs text-red-500 underline" onClick={(e) => { e.stopPropagation(); setSignaturePreview(null); updateCv('signatureUrl', undefined); }}>Remove Signature</button>
                  </div>
                ) : (
                  <>
                    <svg className="w-10 h-10 text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    <p className="text-sm font-semibold text-slate-700">Digitize your signature</p>
                    <p className="text-xs text-slate-400 mt-1">Upload an image of your handwritten sign</p>
                  </>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleSignatureUpload} 
                  className="hidden" 
                  accept="image/*" 
                />
              </div>
            </section>
          </div>

          {/* Preview Side */}
          <div className="sticky top-24 hidden xl:block">
            <div className="mb-4 flex items-center justify-between px-4">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Live Document Preview</span>
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              </div>
            </div>
            <div className="scale-[0.80] origin-top-left -mr-[25%]">
              <div ref={printRef}>
                <CVDocument />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CVBuilder;
