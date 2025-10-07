
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Upload, FileJson, FileCode, Check, Loader2, Library } from "lucide-react";
import InfoTooltip from "../shared/InfoTooltip";

export default function ProjectUploadZone({
  dataFile,
  configFile,
  onDataFileChange,
  setConfigFile,
  xmlContent,
  setXmlContent,
  configMode,
  setConfigMode,
  showConfigLibrary = false,
  onOpenLibrary
}) {
  const [dataDropActive, setDataDropActive] = useState(false);
  const [configDropActive, setConfigDropActive] = useState(false);
  const [dataUploading, setDataUploading] = useState(false);
  const [configUploading, setConfigUploading] = useState(false);

  const handleDataDrop = async (e) => {
    e.preventDefault();
    setDataDropActive(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.json')) {
      setDataUploading(true);
      await new Promise(resolve => setTimeout(resolve, 300)); // Brief delay for UX
      onDataFileChange(file);
      setDataUploading(false);
    } else {
      alert('Please upload a JSON file');
    }
  };

  const handleConfigDrop = async (e) => {
    e.preventDefault();
    setConfigDropActive(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.xml')) {
      setConfigUploading(true);
      await new Promise(resolve => setTimeout(resolve, 300));
      setConfigFile(file);
      setConfigUploading(false);
    } else {
      alert('Please upload an XML file');
    }
  };

  const handleDataFileSelect = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setDataUploading(true);
      await new Promise(resolve => setTimeout(resolve, 300));
      onDataFileChange(file);
      setDataUploading(false);
    }
  };

  const handleConfigFileSelect = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setConfigUploading(true);
      await new Promise(resolve => setTimeout(resolve, 300));
      setConfigFile(file);
      setConfigUploading(false);
    }
  };

  return (
    <div className="grid md:grid-cols-2 gap-6">
      {/* Data File Upload */}
      <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200 upload-zone">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle className="text-xl font-bold text-slate-900">
              Upload Data File
            </CardTitle>
            <InfoTooltip 
              content="This is your exported JSON file from HumanSignal. It contains all the posts that were annotated, along with each annotator's answers. You can download this from your HumanSignal project's export page."
            />
          </div>
          <p className="text-slate-600 mt-2">HumanSignal JSON export (your raw annotation data)</p>
        </CardHeader>
        <CardContent>
          <div
            onDrop={handleDataDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setDataDropActive(true);
            }}
            onDragLeave={() => setDataDropActive(false)}
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
              dataDropActive
                ? 'border-blue-500 bg-blue-50 scale-[1.02]'
                : dataFile
                ? 'border-green-300 bg-green-50'
                : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
            }`}
          >
            {dataUploading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
                <p className="text-sm font-medium text-blue-700">Uploading file...</p>
              </div>
            ) : dataFile ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                  <Check className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{dataFile.name}</p>
                  <p className="text-sm text-slate-500 mt-1">
                    {(dataFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onDataFileChange(null)}
                  className="mt-2"
                >
                  Change File
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
                  <FileJson className="w-6 h-6 text-slate-400" />
                </div>
                <div>
                  <p className="font-medium text-slate-700">
                    Drag and drop your JSON file here
                  </p>
                  <p className="text-sm text-slate-500 mt-1">or click to browse</p>
                </div>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleDataFileSelect}
                  className="hidden"
                  id="data-file-input"
                />
                <Button
                  asChild
                  variant="outline"
                  className="mt-2 hover:bg-slate-100"
                >
                  <label htmlFor="data-file-input" className="cursor-pointer">
                    <Upload className="w-4 h-4 mr-2" />
                    Choose File
                  </label>
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Config File Upload */}
      <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200 config-zone">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle className="text-xl font-bold text-slate-900">
              Add Configuration
            </CardTitle>
            <InfoTooltip 
              content="This is the XML file that defines your annotation interface in HumanSignal - it tells us what questions annotators answered (e.g., 'Is relevant?', 'Sentiment', 'Categories'). You can upload it, paste it, or pick from your saved library."
            />
          </div>
          <p className="text-slate-600 mt-2">XML labeling interface config (defines your questions)</p>
        </CardHeader>
        <CardContent>
          <Tabs value={configMode} onValueChange={setConfigMode}>
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="library" className="text-xs">
                <Library className="w-3 h-3 mr-1" />
                Library
              </TabsTrigger>
              <TabsTrigger value="upload" className="text-xs">
                <Upload className="w-3 h-3 mr-1" />
                Upload
              </TabsTrigger>
              <TabsTrigger value="paste" className="text-xs">
                <FileCode className="w-3 h-3 mr-1" />
                Paste
              </TabsTrigger>
            </TabsList>

            <TabsContent value="library" className="mt-0">
              {showConfigLibrary ? (
                <Button
                  onClick={onOpenLibrary}
                  variant="outline"
                  className="w-full h-32 border-2 border-dashed hover:border-blue-400 hover:bg-blue-50 transition-all"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Library className="w-8 h-8 text-slate-400" />
                    <span className="font-medium">Browse Config Library</span>
                    <span className="text-xs text-slate-500">Select from saved configurations</span>
                  </div>
                </Button>
              ) : (
                <div className="text-center p-8 bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
                  <Library className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">Config library not available</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="upload" className="mt-0">
              <div
                onDrop={handleConfigDrop}
                onDragOver={(e) => {
                  e.preventDefault();
                  setConfigDropActive(true);
                }}
                onDragLeave={() => setConfigDropActive(false)}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-all duration-300 ${
                  configDropActive
                    ? 'border-blue-500 bg-blue-50 scale-[1.02]'
                    : configFile
                    ? 'border-green-300 bg-green-50'
                    : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {configUploading ? (
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                    <p className="text-sm font-medium text-blue-700">Uploading config...</p>
                  </div>
                ) : configFile ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <p className="font-semibold text-slate-900 text-sm">{configFile.name}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setConfigFile(null)}
                      className="mt-1"
                    >
                      Change File
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <FileCode className="w-10 h-10 text-slate-400" />
                    <p className="text-sm font-medium text-slate-700">
                      Drop XML file here
                    </p>
                    <input
                      type="file"
                      accept=".xml"
                      onChange={handleConfigFileSelect}
                      className="hidden"
                      id="config-file-input"
                    />
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="mt-1"
                    >
                      <label htmlFor="config-file-input" className="cursor-pointer">
                        <Upload className="w-3 h-3 mr-1" />
                        Browse
                      </label>
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="paste" className="mt-0">
              <Textarea
                value={xmlContent}
                onChange={(e) => setXmlContent(e.target.value)}
                placeholder="Paste your XML configuration here..."
                className="h-32 font-mono text-xs resize-none"
              />
              {xmlContent && (
                <div className="mt-2 flex items-center gap-2 text-xs text-green-700 bg-green-50 p-2 rounded">
                  <Check className="w-3 h-3" />
                  <span>XML content added ({xmlContent.length} characters)</span>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
