import { EditorContent } from '@tiptap/react';
import { Bold, Heading2, Image, Italic, Link, List, Quote } from 'lucide-react';

export default function RichTextEditor({ editor, onOpenMediaPicker }) {
  if (!editor) return null;

  const addLink = () => {
    const url = window.prompt('Enter link URL');
    if (!url) return;
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const addImage = () => {
    if (onOpenMediaPicker) {
      onOpenMediaPicker();
      return;
    }
    const url = window.prompt('Enter image URL');
    if (!url) return;
    editor.chain().focus().setImage({ src: url }).run();
  };

  const tools = [
    { label: 'Bold', icon: Bold, active: editor.isActive('bold'), action: () => editor.chain().focus().toggleBold().run() },
    { label: 'Italic', icon: Italic, active: editor.isActive('italic'), action: () => editor.chain().focus().toggleItalic().run() },
    { label: 'Heading', icon: Heading2, active: editor.isActive('heading', { level: 2 }), action: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: 'List', icon: List, active: editor.isActive('bulletList'), action: () => editor.chain().focus().toggleBulletList().run() },
    { label: 'Quote', icon: Quote, active: editor.isActive('blockquote'), action: () => editor.chain().focus().toggleBlockquote().run() },
    { label: 'Link', icon: Link, active: editor.isActive('link'), action: addLink },
    { label: 'Choose Image', icon: Image, active: false, action: addImage },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-wrap gap-1 border-b border-slate-100 p-2 bg-slate-50/50">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              title={tool.label}
              onClick={tool.action}
              className={`rounded-md p-1.5 transition-colors ${tool.active ? 'bg-blue-100 text-blue-700 font-bold' : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-800'}`}
            >
              <Icon size={15} />
            </button>
          );
        })}
      </div>
      <EditorContent editor={editor} className="prose prose-sm max-w-none p-3.5 [&_.ProseMirror]:min-h-36 [&_.ProseMirror]:outline-none" />
    </div>
  );
}
