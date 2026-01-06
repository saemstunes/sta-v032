
import React, { useState } from 'react';
import { useResourceLibrary, ResourceEntityType } from '@/hooks/useResourceLibrary';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, Video, Music, Link as LinkIcon, Download, ExternalLink, BookOpen, File, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface ResourceListProps {
    entityType: ResourceEntityType;
    entityId: string;
    title?: string;
    className?: string;
}

const ResourceList: React.FC<ResourceListProps> = ({ entityType, entityId, title = "Resources", className }) => {
    const { resources, isLoading } = useResourceLibrary(entityType, entityId);
    const [selectedResource, setSelectedResource] = useState<any>(null);

    if (isLoading) {
        return <div className="flex justify-center p-4"><Loader2 className="animate-spin" /></div>;
    }

    if (resources.length === 0) {
        return null; // Don't show anything if no resources
    }

    const getIcon = (type: string) => {
        switch (type) {
            case 'pdf': return <FileText className="h-5 w-5 text-red-500" />;
            case 'video': return <Video className="h-5 w-5 text-blue-500" />;
            case 'audio': return <Music className="h-5 w-5 text-purple-500" />;
            case 'link': return <LinkIcon className="h-5 w-5 text-green-500" />;
            case 'book': return <BookOpen className="h-5 w-5 text-amber-500" />;
            default: return <File className="h-5 w-5 text-gray-500" />;
        }
    };

    return (
        <Card className={className}>
            <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
                {resources.map((resource) => (
                    <div key={resource.id} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                                {getIcon(resource.resource_type)}
                            </div>
                            <div>
                                <h4 className="font-medium text-sm leading-none mb-1">{resource.title}</h4>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <span className="capitalize">{resource.resource_type}</span>
                                    {resource.file_size_mb && <span>• {resource.file_size_mb} MB</span>}
                                </div>
                            </div>
                        </div>

                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="ghost" size="sm" onClick={() => setSelectedResource(resource)}>
                                    {resource.resource_type === 'link' ? <ExternalLink className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
                                <DialogHeader>
                                    <DialogTitle>{resource.title}</DialogTitle>
                                </DialogHeader>
                                <div className="flex-1 bg-muted rounded-md overflow-hidden flex items-center justify-center relative">
                                    {resource.resource_type === 'pdf' ? (
                                        <iframe src={resource.resource_url} className="w-full h-full" title={resource.title} />
                                    ) : resource.resource_type === 'video' ? (
                                        <video src={resource.resource_url} controls className="max-h-full max-w-full" />
                                    ) : resource.resource_type === 'audio' ? (
                                        <audio src={resource.resource_url} controls className="w-full max-w-md p-4 bg-white rounded shadow" />
                                    ) : (
                                        <div className="text-center p-8">
                                            <p className="mb-4">This resource cannot be integrated directly.</p>
                                            <Button asChild>
                                                <a href={resource.resource_url} target="_blank" rel="noopener noreferrer">
                                                    Open in New Tab <ExternalLink className="ml-2 h-4 w-4" />
                                                </a>
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};

export default ResourceList;
