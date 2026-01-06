
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Lock, CreditCard, Check } from 'lucide-react';
import { usePayment } from '@/hooks/usePayment';

interface PurchaseModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: {
        id: string;
        title: string;
        type: 'course' | 'module' | 'class';
        price: number;
        description?: string;
    };
}

const PurchaseModal: React.FC<PurchaseModalProps> = ({ isOpen, onClose, item }) => {
    const { initiatePurchase, confirmPurchase } = usePayment();
    const [step, setStep] = useState<'summary' | 'processing' | 'success'>('summary');
    const [pendingPurchaseId, setPendingPurchaseId] = useState<string | null>(null);

    const handlePurchase = () => {
        initiatePurchase.mutate({
            items: [{ type: item.type, id: item.id }],
            totalAmount: item.price
        }, {
            onSuccess: (data) => {
                setPendingPurchaseId(data.id);
                setStep('processing');

                // Simulate payment gateway delay then confirm
                setTimeout(() => {
                    confirmPurchase.mutate(data.id, {
                        onSuccess: () => {
                            setStep('success');
                        }
                    });
                }, 2000);
            }
        });
    };

    const handleClose = () => {
        setStep('summary');
        setPendingPurchaseId(null);
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{step === 'success' ? 'Purchase Successful!' : 'Unlock Content'}</DialogTitle>
                    <DialogDescription>
                        {step === 'summary' && "Review your selection and proceed to payment."}
                        {step === 'processing' && "Processing your secure payment..."}
                        {step === 'success' && "You now have full access to this content."}
                    </DialogDescription>
                </DialogHeader>

                <div className="py-6">
                    {step === 'summary' && (
                        <div className="space-y-4">
                            <div className="p-4 border rounded-lg bg-card">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <h4 className="font-semibold">{item.title}</h4>
                                        <p className="text-sm text-muted-foreground capitalize">{item.type}</p>
                                    </div>
                                    <div className="font-bold text-lg">
                                        KES {item.price.toLocaleString()}
                                    </div>
                                </div>
                                {item.description && (
                                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{item.description}</p>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 'processing' && (
                        <div className="flex flex-col items-center justify-center py-8 space-y-4">
                            <Loader2 className="h-12 w-12 animate-spin text-primary" />
                            <p className="text-sm text-center text-muted-foreground">
                                Connecting to payment provider...
                            </p>
                        </div>
                    )}

                    {step === 'success' && (
                        <div className="flex flex-col items-center justify-center py-6 space-y-4">
                            <div className="h-16 w-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                                <Check className="h-8 w-8 text-green-600 dark:text-green-400" />
                            </div>
                            <p className="text-center font-medium">Thank you for your purchase!</p>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    {step === 'summary' && (
                        <Button onClick={handlePurchase} disabled={initiatePurchase.isPending} className="w-full">
                            {initiatePurchase.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CreditCard className="mr-2 h-4 w-4" />}
                            Confirm Payment of KES {item.price.toLocaleString()}
                        </Button>
                    )}
                    {step === 'success' && (
                        <Button onClick={handleClose} className="w-full bg-green-600 hover:bg-green-700">
                            Start Learning
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default PurchaseModal;
