/**
 * PaymentDialog - 支付弹窗组件
 * 支持选择支付方式并完成支付
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { PAYMENT_METHODS, CURRENCIES, type PaymentMethod } from "../api/skill-marketplace";
import { Copy, ExternalLink, CheckCircle, AlertCircle, Wallet, CreditCard, Coins } from "lucide-react";

// 模拟当前用户 ID
const CURRENT_USER_ID = "user-001";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount: number;
  productName: string;
  productId: string;
  onSuccess?: () => void;
}

export function PaymentDialog({
  open,
  onOpenChange,
  amount,
  productName,
  productId,
  onSuccess,
}: PaymentDialogProps) {
  const [step, setStep] = useState<"select" | "crypto" | "fiat" | "processing" | "success">("select");
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState("ETH");
  const [customAmount, setCustomAmount] = useState(amount.toString());
  const [loading, setLoading] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [copied, setCopied] = useState(false);

  // 重置状态
  useEffect(() => {
    if (open) {
      setStep("select");
      setSelectedMethod(null);
      setCustomAmount(amount.toString());
    }
  }, [open, amount]);

  const getMethodsByType = (type: PaymentMethod["type"]) => {
    return PAYMENT_METHODS.filter((m) => m.type === type);
  };

  const handleMethodSelect = (method: PaymentMethod) => {
    setSelectedMethod(method);
    // 默认选择支持的货币
    if (method.supportedCurrencies && method.supportedCurrencies.length > 0) {
      setSelectedCurrency(method.supportedCurrencies[0]);
    }

    if (method.type === "crypto") {
      setStep("crypto");
    } else if (method.type === "fiat") {
      setStep("fiat");
    } else {
      // 余额支付直接处理
      handleBalancePay();
    }
  };

  const handleBalancePay = async () => {
    setLoading(true);
    setStep("processing");
    try {
      // 模拟余额支付成功
      await new Promise((resolve) => setTimeout(resolve, 1500));
      setStep("success");
      onSuccess?.();
    } catch (error) {
      console.error("Payment failed:", error);
      setStep("select");
    } finally {
      setLoading(false);
    }
  };

  const handleCryptoPay = async () => {
    setLoading(true);
    setStep("processing");
    try {
      // 模拟生成充值地址
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setWalletAddress("0x" + Math.random().toString(16).slice(2, 42));
      // 继续等待确认（模拟）
      await new Promise((resolve) => setTimeout(resolve, 2000));
      setStep("success");
      onSuccess?.();
    } catch (error) {
      console.error("Payment failed:", error);
      setStep("crypto");
    } finally {
      setLoading(false);
    }
  };

  const handleFiatPay = async () => {
    setLoading(true);
    setStep("processing");
    try {
      // 模拟跳转支付网关
      await new Promise((resolve) => setTimeout(resolve, 1000));
      // 模拟返回成功
      setPaymentUrl("https://payment-gateway.com/pay/simulated");
      setStep("success");
      onSuccess?.();
    } catch (error) {
      console.error("Payment failed:", error);
      setStep("fiat");
    } finally {
      setLoading(false);
    }
  };

  const copyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const calculateFee = () => {
    if (!selectedMethod) return 0;
    const amt = parseFloat(customAmount) || 0;
    if (selectedMethod.id === "usdt") {
      return selectedMethod.fee;
    }
    return amt * selectedMethod.fee;
  };

  const calculateNet = () => {
    return (parseFloat(customAmount) || 0) - calculateFee();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>支付</DialogTitle>
          <DialogDescription>
            购买：{productName}
          </DialogDescription>
        </DialogHeader>

        {step === "select" && (
          <div className="space-y-4">
            <div className="text-2xl font-bold text-center py-4">
              {customAmount} ETH
            </div>

            <Tabs defaultValue="crypto" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="crypto" className="flex gap-1">
                  <Coins className="h-4 w-4" /> 加密货币
                </TabsTrigger>
                <TabsTrigger value="fiat" className="flex gap-1">
                  <CreditCard className="h-4 w-4" /> 法币
                </TabsTrigger>
                <TabsTrigger value="balance" className="flex gap-1">
                  <Wallet className="h-4 w-4" /> 余额
                </TabsTrigger>
              </TabsList>

              <TabsContent value="crypto" className="space-y-2">
                {getMethodsByType("crypto").map((method) => (
                  <button
                    key={method.id}
                    onClick={() => handleMethodSelect(method)}
                    className="w-full flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
                        <Coins className="h-5 w-5 text-orange-600" />
                      </div>
                      <div className="text-left">
                        <div className="font-medium">{method.name}</div>
                        <div className="text-xs text-slate-500">手续费: {method.fee * 100}%</div>
                      </div>
                    </div>
                    <Badge variant="outline">最低 {method.minAmount}</Badge>
                  </button>
                ))}
              </TabsContent>

              <TabsContent value="fiat" className="space-y-2">
                {getMethodsByType("fiat").map((method) => (
                  <button
                    key={method.id}
                    onClick={() => handleMethodSelect(method)}
                    className="w-full flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                        <CreditCard className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="text-left">
                        <div className="font-medium">{method.name}</div>
                        <div className="text-xs text-slate-500">手续费: {method.fee * 100}%</div>
                      </div>
                    </div>
                  </button>
                ))}
              </TabsContent>

              <TabsContent value="balance" className="space-y-2">
                {getMethodsByType("balance").map((method) => (
                  <button
                    key={method.id}
                    onClick={() => handleMethodSelect(method)}
                    className="w-full flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                        <Wallet className="h-5 w-5 text-green-600" />
                      </div>
                      <div className="text-left">
                        <div className="font-medium">{method.name}</div>
                        <div className="text-xs text-slate-500">免手续费</div>
                      </div>
                    </div>
                  </button>
                ))}
              </TabsContent>
            </Tabs>
          </div>
        )}

        {step === "crypto" && selectedMethod && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-sm text-slate-500 mb-2">充值到以下地址</div>
              <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-lg font-mono text-sm break-all">
                {walletAddress || "生成中..."}
              </div>
              {walletAddress && (
                <Button variant="ghost" size="sm" onClick={copyAddress} className="mt-2">
                  {copied ? <CheckCircle className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                  {copied ? "已复制" : "复制地址"}
                </Button>
              )}
            </div>

            <div className="text-sm text-slate-500 text-center">
              <AlertCircle className="h-4 w-4 inline mr-1" />
              请确认转账金额正确，转账完成后自动确认
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("select")} className="flex-1">
                返回
              </Button>
              <Button onClick={handleCryptoPay} disabled={loading} className="flex-1">
                {loading ? "处理中..." : "我已转账"}
              </Button>
            </div>
          </div>
        )}

        {step === "fiat" && selectedMethod && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-lg font-medium mb-2">{selectedMethod.name}</div>
              <div className="text-2xl font-bold">{customAmount} {selectedCurrency}</div>
              <div className="text-sm text-slate-500 mt-2">
                手续费: {calculateFee().toFixed(2)} {selectedCurrency}
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("select")} className="flex-1">
                返回
              </Button>
              <Button onClick={handleFiatPay} disabled={loading} className="flex-1">
                {loading ? "跳转中..." : "立即支付"}
              </Button>
            </div>
          </div>
        )}

        {step === "processing" && (
          <div className="text-center py-8">
            <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
            <div className="text-lg font-medium">处理中...</div>
            <div className="text-sm text-slate-500">请稍候</div>
          </div>
        )}

        {step === "success" && (
          <div className="text-center py-8">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <div className="text-lg font-medium">支付成功</div>
            <div className="text-sm text-slate-500 mt-2">感谢您的购买</div>
            <Button onClick={() => onOpenChange(false)} className="mt-4">
              完成
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}