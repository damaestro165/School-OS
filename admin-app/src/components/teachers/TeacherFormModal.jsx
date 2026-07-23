import { useEffect, useRef, useState } from 'react';
import { BookOpen, Clock, FileText, Phone, Shield, Trash2, UploadCloud, User, X } from 'lucide-react';
import Button from '../common/Button';
import Input, { Select } from '../common/Input';

export default function TeacherFormModal({
  isOpen,
  onClose,
  selectedStaff,
  formData,
  setFormData,
  errors,
  setErrors,
  submitting,
  docUploading,
  onSubmit,
  onUploadDocument,
  subjectOptions = [],
  classOptions = [],
  departmentOptions = ['Teaching', 'Administration', 'Bursary', 'Transport', 'Health', 'Security', 'Operations'],
  categoryOptions = ['teacher', 'administrator', 'accountant', 'support'],
  permissionPresets = {},
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) setActiveTab('overview');
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-md">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="relative z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-blue-200 bg-blue-100 text-lg font-bold text-blue-700 shadow-inner">
              {formData.photoPreview || formData.avatar || selectedStaff?.avatar ? (
                <img src={formData.photoPreview || formData.avatar || selectedStaff?.avatar} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <>
                  {formData.firstName?.[0] || 'U'}
                  {formData.lastName?.[0] || 'N'}
                </>
              )}
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                {selectedStaff ? `${formData.firstName} ${formData.lastName}` : 'New Staff Profile'}
              </h3>
              <p className="text-sm font-medium capitalize text-blue-600">
                {formData.role || 'unassigned role'} - {formData.status.replace('_', ' ')}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
            <X size={24} />
          </button>
        </div>

        <div className="flex gap-1 overflow-x-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden border-b border-slate-200 bg-slate-50/80 px-4 pt-2">
          {[
            { id: 'overview', icon: User, label: 'Overview & Contact' },
            { id: 'assignments', icon: BookOpen, label: 'Classes & Roles' },
            { id: 'history', icon: Clock, label: 'Employment History' },
            { id: 'documents', icon: FileText, label: 'Documents' },
            { id: 'permissions', icon: Shield, label: 'Permissions' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-t-xl px-4 py-2.5 text-sm font-bold transition-colors ${
                activeTab === tab.id
                  ? '-mb-px border border-b-white bg-white text-blue-700 shadow-sm'
                  : 'text-slate-500 hover:bg-slate-100/60 hover:text-slate-700'
              }`}
            >
              <tab.icon size={16} className={activeTab === tab.id ? 'text-blue-500' : 'text-slate-400'} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative z-0 flex-1 overflow-y-auto bg-white p-6">
          <form id="teacher-profile-form" onSubmit={onSubmit} className="space-y-6">
            {errors.submit ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {errors.submit}
              </div>
            ) : null}
            {activeTab === 'overview' ? (
              <div className="space-y-6">
                {/* Profile Picture Upload Section */}
                <div className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-center">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-slate-200 bg-white text-2xl font-bold text-slate-400 shadow-sm">
                    {formData.photoPreview || formData.avatar || selectedStaff?.avatar ? (
                      <img src={formData.photoPreview || formData.avatar || selectedStaff?.avatar} alt="Staff avatar" className="h-full w-full object-cover" />
                    ) : (
                      <span>
                        {formData.firstName?.[0] || 'U'}
                        {formData.lastName?.[0] || 'N'}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <label className="block text-sm font-semibold text-slate-800">Profile Picture</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setFormData({
                              ...formData,
                              photoFile: file,
                              photoPreview: reader.result,
                            });
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="block w-full text-xs text-slate-500 file:mr-4 file:rounded-xl file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                    />
                    <p className="text-xs text-slate-400">Accepted formats: JPG, PNG, WEBP (Max 5MB)</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Input label="First Name" required error={errors.firstName} value={formData.firstName} onChange={(e) => { setFormData({ ...formData, firstName: e.target.value }); if (errors.firstName) setErrors({ ...errors, firstName: null }); }} />
                  <Input label="Last Name" required error={errors.lastName} value={formData.lastName} onChange={(e) => { setFormData({ ...formData, lastName: e.target.value }); if (errors.lastName) setErrors({ ...errors, lastName: null }); }} />
                  <Input label="Email Address" type="email" required error={errors.email} value={formData.email} onChange={(e) => { setFormData({ ...formData, email: e.target.value }); if (errors.email) setErrors({ ...errors, email: null }); }} />
                  <Input label="Phone Number" type="tel" error={errors.phone} value={formData.phone} onChange={(e) => { setFormData({ ...formData, phone: e.target.value }); if (errors.phone) setErrors({ ...errors, phone: null }); }} />
                  <Select
                    label="System Role"
                    value={formData.role}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      const nextCategory = nextRole === 'admin' ? 'administrator' : nextRole === 'accountant' ? 'accountant' : 'teacher';
                      setFormData({
                        ...formData,
                        role: nextRole,
                        staffCategory: nextCategory,
                        department: nextRole === 'admin' ? 'Administration' : nextRole === 'accountant' ? 'Bursary' : formData.department || 'Teaching',
                        permissions: permissionPresets[nextCategory] || formData.permissions || [],
                      });
                    }}
                  >
                    <option value="teacher">Teacher</option>
                    <option value="admin">Administrator</option>
                    <option value="accountant">Accountant</option>
                  </Select>
                  <Select
                    label="Staff Category"
                    value={formData.staffCategory || 'teacher'}
                    onChange={(e) => {
                      const nextCategory = e.target.value;
                      setFormData({
                        ...formData,
                        staffCategory: nextCategory,
                        permissions: permissionPresets[nextCategory] || formData.permissions || [],
                      });
                    }}
                  >
                    {categoryOptions.map((option) => (
                      <option key={option} value={option}>{option.replace('_', ' ')}</option>
                    ))}
                  </Select>
                  <Select label="Department" value={formData.department || 'Teaching'} onChange={(e) => setFormData({ ...formData, department: e.target.value })}>
                    {departmentOptions.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </Select>
                  <Select label="Employment Status" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="on_leave">On Leave</option>
                    <option value="terminated">Terminated</option>
                  </Select>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <h4 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
                    <Phone size={16} className="rounded bg-blue-50 p-0.5 text-blue-400" /> Emergency Contact
                  </h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input label="Contact Name" value={formData.emergencyContact?.name || ''} onChange={(e) => setFormData({ ...formData, emergencyContact: { ...formData.emergencyContact, name: e.target.value } })} />
                    <Input label="Relationship" value={formData.emergencyContact?.relationship || ''} onChange={(e) => setFormData({ ...formData, emergencyContact: { ...formData.emergencyContact, relationship: e.target.value } })} />
                    <Input label="Phone" type="tel" error={errors.emergencyPhone} value={formData.emergencyContact?.phone || ''} onChange={(e) => { setFormData({ ...formData, emergencyContact: { ...formData.emergencyContact, phone: e.target.value } }); if (errors.emergencyPhone) setErrors({ ...errors, emergencyPhone: null }); }} />
                  </div>
                </div>
              </div>
            ) : null}

            {activeTab === 'assignments' ? (
              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                  <h3 className="text-lg font-extrabold text-slate-800">Class & Subject Assignments</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Select subjects taught, teaching classes, and any class teacher responsibility.
                  </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h4 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Subjects</h4>
                    {subjectOptions.length > 0 ? (
                      <div className="grid gap-3">
                        {subjectOptions.map((subject) => (
                          <label key={subject._id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                              checked={(formData.subjects || []).includes(subject._id)}
                              onChange={(e) => {
                                const current = formData.subjects || [];
                                const next = e.target.checked
                                  ? [...current, subject._id]
                                  : current.filter((item) => item !== subject._id);
                                setFormData({ ...formData, subjects: next });
                              }}
                            />
                            <span>{subject.name}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">No subjects created yet. Create them from Academics.</p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h4 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Teaching Classes</h4>
                    {classOptions.length > 0 ? (
                      <div className="grid gap-3">
                        {classOptions.map((item) => (
                          <label key={item._id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                              checked={(formData.assignedClasses || []).includes(item._id)}
                              onChange={(e) => {
                                const current = formData.assignedClasses || [];
                                const next = e.target.checked
                                  ? [...current, item._id]
                                  : current.filter((classId) => classId !== item._id);
                                setFormData({ ...formData, assignedClasses: next });
                              }}
                            />
                            <span>{item.name}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">No classes created yet. Create them from Academics.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-5">
                  <h4 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Class Teacher Assignment</h4>
                  {errors.classTeacherClasses ? (
                    <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{errors.classTeacherClasses}</p>
                  ) : null}
                  {classOptions.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {classOptions.map((item) => (
                        <label key={item._id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            checked={(formData.classTeacherClasses || []).includes(item._id)}
                            onChange={(e) => {
                              const current = formData.classTeacherClasses || [];
                              const next = e.target.checked
                                ? [...current, item._id]
                                : current.filter((classId) => classId !== item._id);
                              setFormData({ ...formData, classTeacherClasses: next });
                            }}
                          />
                          <span>{item.name}</span>
                          {item.classTeacher?._id && item.classTeacher?._id !== selectedStaff?._id ? (
                            <span className="ml-auto text-xs text-amber-600">Assigned</span>
                          ) : null}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">No classes created yet. Create them from Academics.</p>
                  )}
                </div>

                <div className="rounded-2xl border border-dashed border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
                  Need more options? Open the Academics page to create subjects and class groups first.
                </div>
              </div>
            ) : null}

            {activeTab === 'history' ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between rounded-2xl border border-blue-100/50 bg-blue-50/80 p-5">
                  <div>
                    <h4 className="font-extrabold tracking-tight text-slate-900">Employment Timeline</h4>
                    <p className="text-xs font-medium text-blue-600">Log previous schools or organizational roles.</p>
                  </div>
                  <Button type="button" variant="primary" size="sm" onClick={() => setFormData({ ...formData, employmentHistory: [...formData.employmentHistory, { employer: '', jobRole: '', startDate: '', endDate: '' }] })} className="bg-blue-600 shadow-sm hover:bg-blue-700">+ Add Record</Button>
                </div>

                {formData.employmentHistory.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 py-12 text-center">
                    <Clock size={32} className="mx-auto mb-3 text-slate-300" />
                    <p className="font-bold text-slate-600">No history records plotted.</p>
                    <p className="mt-1 text-sm font-medium text-slate-400">Click the Add Record button to build the timeline.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {formData.employmentHistory.map((hist, idx) => (
                      <div key={idx} className="group relative rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] transition-colors hover:border-blue-300">
                        <button type="button" onClick={() => {
                          const next = [...formData.employmentHistory];
                          next.splice(idx, 1);
                          setFormData({ ...formData, employmentHistory: next });
                        }} className="absolute right-5 top-5 rounded-xl p-2 text-slate-300 transition-colors hover:bg-red-50 hover:text-red-500">
                          <Trash2 size={16} />
                        </button>
                        <div className="mr-10 grid grid-cols-1 gap-5 md:grid-cols-2">
                          <Input label="Employer / School" value={hist.employer} onChange={(e) => {
                            const next = [...formData.employmentHistory];
                            next[idx].employer = e.target.value;
                            setFormData({ ...formData, employmentHistory: next });
                          }} />
                          <Input label="Job Role" value={hist.jobRole} onChange={(e) => {
                            const next = [...formData.employmentHistory];
                            next[idx].jobRole = e.target.value;
                            setFormData({ ...formData, employmentHistory: next });
                          }} />
                          <Input label="Start Date" type="date" value={hist.startDate || ''} onChange={(e) => {
                            const next = [...formData.employmentHistory];
                            next[idx].startDate = e.target.value;
                            setFormData({ ...formData, employmentHistory: next });
                          }} />
                          <Input label="End Date" type="date" value={hist.endDate || ''} onChange={(e) => {
                            const next = [...formData.employmentHistory];
                            next[idx].endDate = e.target.value;
                            setFormData({ ...formData, employmentHistory: next });
                          }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {activeTab === 'documents' ? (
              <div className="space-y-6">
                {!selectedStaff ? (
                  <div className="flex items-start gap-4 rounded-2xl border border-amber-200/60 bg-amber-50 p-5 text-sm">
                    <div className="shrink-0 rounded-xl bg-amber-100 p-2 text-amber-600"><Shield size={20} /></div>
                    <div>
                      <p className="text-base font-bold text-amber-900">Profile Must Be Saved First</p>
                      <p className="mt-1 font-medium text-amber-700">Create this profile before uploading documents.</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="group cursor-pointer rounded-3xl border-2 border-dashed border-blue-200 bg-blue-50/50 p-10 text-center transition-all hover:border-blue-400 hover:bg-blue-50" onClick={() => fileInputRef.current?.click()}>
                      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-blue-100 bg-white shadow-sm transition-transform group-hover:scale-110">
                        <UploadCloud size={32} className="text-blue-500" />
                      </div>
                      <p className="text-lg font-extrabold text-blue-900">Click to Upload Credential</p>
                      <p className="mt-1 text-sm font-medium text-blue-500">PDF, JPG, or PNG up to 10MB</p>
                      <input type="file" ref={fileInputRef} className="hidden" onChange={onUploadDocument} accept="image/*,.pdf" />
                    </div>

                    {docUploading ? <p className="text-sm font-bold text-blue-600">Uploading secure file to the vault...</p> : null}

                    <div className="space-y-4">
                      <h4 className="pl-2 text-xs font-extrabold uppercase tracking-widest text-slate-400">Vault Files ({formData.documents.length})</h4>
                      {formData.documents.length === 0 ? (
                        <p className="pl-2 text-sm font-medium text-slate-400">No documents currently assigned.</p>
                      ) : (
                        formData.documents.map((doc, i) => (
                          <div key={i} className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-blue-300">
                            <div className="flex items-center gap-4">
                              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><FileText size={24} /></div>
                              <div>
                                <p className="text-base font-bold text-slate-900 transition-colors group-hover:text-blue-700">{doc.title}</p>
                                <p className="mt-0.5 text-xs font-medium text-slate-500">{doc.uploadedAt ? `Uploaded ${new Date(doc.uploadedAt).toLocaleDateString()}` : 'Uploaded document'}</p>
                              </div>
                            </div>
                            {doc.fileUrl ? <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="rounded-xl bg-blue-50 px-4 py-2 text-sm font-bold text-blue-600 transition-all hover:border-blue-600 hover:bg-blue-600 hover:text-white">View Source</a> : null}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {activeTab === 'permissions' ? (
              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="text-lg font-extrabold text-slate-800">Access Control</h3>
                  <p className="mt-1 text-sm text-slate-500">Permission presets are applied from the staff category and can be adjusted here.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {Array.from(new Set(Object.values(permissionPresets).flat())).map((permission) => (
                    <label key={permission} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        checked={(formData.permissions || []).includes(permission)}
                        onChange={(e) => {
                          const current = formData.permissions || [];
                          const next = e.target.checked ? [...current, permission] : current.filter((item) => item !== permission);
                          setFormData({ ...formData, permissions: next });
                        }}
                      />
                      <span>{permission}</span>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}
          </form>
        </div>

        <div className="relative z-10 flex items-center justify-end gap-4 rounded-b-2xl border-t border-slate-200 bg-slate-50/80 px-6 py-5">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition-all hover:bg-slate-100 hover:text-slate-900">
            Close Window
          </button>
          <Button type="submit" form="teacher-profile-form" variant="primary" disabled={submitting} className="rounded-xl bg-blue-600 px-6 py-2.5 font-bold shadow-md hover:bg-blue-700 hover:shadow-lg">
            {submitting ? 'Saving...' : selectedStaff ? 'Save Master Record' : 'Deploy Staff Record'}
          </Button>
        </div>
      </div>
    </div>
  );
}
