/**
 * TopUpPage - 充值页面
 * 支持加密货币充值地址生成、法币支付跳转
 */

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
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
import { PAYMENT_METHODS, CURRENCIES } from "../api/skill-marketplace";
import { Coins, CreditCard, Wallet, Copy, CheckCircle, QrCode, ArrowRight } from "lucide-react";

// 模拟当前用户 ID
const CURRENT_USER_ID = "user-001";

export function TopUpPage() {
  const [step, setStep] = useState<"input" | "crypto" | "fiat" | "success">("input");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USDT");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [paymentUrl, setPaymentUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [loading, setLoading] = useState(false);

  const getMethodsByType = (type: string) => {
    return PAYMENT_METHODS.filter((m) => m.type === type);
  };

  const handleCreateOrder = async () => {
    if (!amount || !paymentMethod) return;

    setLoading(true);
    try {
      if (paymentMethod === "eth" || paymentMethod === "btc" || paymentMethod === "usdt") {
        // 加密货币充值
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setWalletAddress("0x" + Math.random().toString(16).slice(2, 42));
        setOrderId("topup-" + Date.now());
        setStep("crypto");
      } else if (paymentMethod === "alipay" || paymentMethod === "wechat" || paymentMethod === "bank_card") {
        // 法币充值
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setPaymentUrl("https://payment-gateway.com/topup/simulated");
        setOrderId("topup-" + Date.now());
        setStep("fiat");
      }
    } catch (error) {
      console.error("Create top-up order failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const copyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getMethodName = (id: string) => {
    return PAYMENT_METHODS.find((m) => m.id === id)?.name || id;
  };

  const calculateFee = () => {
    const method = PAYMENT_METHODS.find((m) => m.id === paymentMethod);
    if (!method) return 0;
    const amt = parseFloat(amount) || 0;
    if (method.id === "usdt") return method.fee;
    return amt * method.fee;
  };

  const getReceiveAmount = () => {
    return (parseFloat(amount) || 0) - calculateFee();
  };

  if (step === "crypto" || step === "fiat") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800">
        <div className="container mx-auto px-4 py-6 max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="h-5 w-5" />
                充值
              </CardTitle>
              <CardDescription>
                订单号: {orderId}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {step === "crypto" && (
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="text-sm text-slate-500 mb-2">向以下地址转账</div>
                    <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-lg font-mono text-sm break-all">
                      {walletAddress}
                    </div>
                    <Button variant="ghost" size="sm" onClick={copyAddress} className="mt-2">
                      {copied ? <CheckCircle className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                      {copied ? "已复制" : "复制地址"}
                    </Button>
                  </div>

                  <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 rounded-lg p-4">
                    <div className="text-sm text-amber-800 dark:text-amber-200">
                      <strong>注意：</strong>
                      <ul className="list-disc list-inside mt-1 space-y-1">
                        <li>请确认转账网络正确（ERC20）</li>
                        <li>转账金额需与订单一致</li>
                        <li>转账完成后系统会自动确认</li>
                      </ul>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <Button variant="outline" onClick={() => setStep("input")} className="flex-1">
                      修改订单
                    </Button>
                    <Button onClick={() => setStep("success")} className="flex-1">
                      我已转账
                    </Button>
                  </div>
                </div>
              )}

              {step === "fiat" && (
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="text-lg font-medium">{getMethodName(paymentMethod)}</div>
                    <div className="text-3xl font-bold mt-2">{amount} {currency}</div>
                    <div className="text-sm text-slate-500 mt-2">
                      预计到账: {getReceiveAmount().toFixed(2)} {currency} (手续费 {calculateFee().toFixed(2)})
                    </div>
                  </div>

                  <Button onClick={() => {
                    // 模拟打开支付页面
                    window.open(paymentUrl, "_blank");
                    setStep("success");
                  }} className="w-full" size="lg">
                    打开支付页面 <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>

                  <Button variant="outline" onClick={() => setStep("input")} className="w-full">
                    返回
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (step === "success") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800">
        <div className="container mx-auto px-4 py-6 max-w-2xl">
          <Card>
            <CardContent className="pt-8 pb-8 text-center">
              <CheckCircle className="h-20 w-20 text-green-500 mx-auto mb-4" />
              <div className="text-2xl font-bold">充值成功</div>
              <div className="text-slate-500 mt-2">
                您的账户将很快收到充值
              </div>
              <Button onClick={() => setStep("input")} className="mt-6">
                继续充值
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-6">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold mb-6">充值</h1>

          <Card>
            <CardHeader>
              <CardTitle>选择充值方式</CardTitle>
              <CardDescription>
                支持多种充值方式，请选择适合您的方式
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 充值金额 */}
              <div className="space-y-2">
                <Label>充值金额</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="请输入金额"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="flex-1"
                  />
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* 支付方式 */}
              <div className="space-y-2">
                <Label>支付方式</Label>
                <Tabs defaultValue="crypto">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="crypto">加密货币</TabsTrigger>
                    <TabsTrigger value="fiat">法币</TabsTrigger>
                    <TabsTrigger value="balance">余额</TabsTrigger>
                  </TabsList>

                  <TabsContent value="crypto" className="space-y-2 mt-4">
                    {getMethodsByType("crypto").map((method) => (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id)}
                        className={`w-full flex items-center justify-between p-3 border rounded-lg transition-colors ${
                          paymentMethod === method.id
                            ? "border-primary bg-primary/5"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
                            <Coins className="h-5 w-5 text-orange-600" />
                          </div>
                          <div className="text-left">
                            <div className="font-medium">{method.name}</div>
                            <div className="text-xs text-slate-500">
                              手续费: {method.id === "usdt" ? `${method.fee} USDT` : `${method.fee * 100}%`}
                            </div>
                          </div>
                        </div>
                        <Badge variant="outline">最低 {method.minAmount}</Badge>
                      </button>
                    ))}
                  </TabsContent>

                  <TabsContent value="fiat" className="space-y-2 mt-4">
                    {getMethodsByType("fiat").map((method) => (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id)}
                        className={`w-full flex items-center justify-between p-3 border rounded-lg transition-colors ${
                          paymentMethod === method.id
                            ? "border-primary bg-primary/5"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                            <CreditCard className="h-5 w-5 text-blue-600" />
                          </div>
                          <div className="text-left">
                            <div className="font-medium">{method.name}</div>
                            <div className="text-xs text-slate-500">
                              手续费: {method.fee * 100}%
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </TabsContent>

                  <TabsContent value="balance" className="space-y-2 mt-4">
                    <button
                      onClick={() => setPaymentMethod("balance")}
                      className={`w-full flex items-center justify-between p-3 border rounded-lg transition-colors ${
                        paymentMethod === "balance"
                          ? "border-primary bg-primary/5"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                          <Wallet className="h-5 w-5 text-green-600" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium">余额支付</div>
                          <div className="text-xs text-slate-500">免手续费</div>
                        </div>
                      </div>
                    </button>
                  </TabsContent>
                </Tabs>
              </div>

              {/* 手续费说明 */}
              {amount && paymentMethod && (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">充值金额</span>
                    <span>{amount} {currency}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-2">
                    <span className="text-slate-500">手续费</span>
                    <span>{calculateFee().toFixed(4)} {currency}</span>
                  </div>
                  <div className="flex justify-between font-medium mt-2 pt-2 border-t">
                    <span>实际到账</span>
                    <span>{getReceiveAmount().toFixed(4)} {currency}</span>
                  </div>
                </div>
              )}

              <Button
                onClick={handleCreateOrder}
                disabled={!amount || !paymentMethod || loading}
                className="w-full"
                size="lg"
              >
                {loading ? "处理中..." : "下一步"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}