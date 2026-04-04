/**
 * WithdrawPage - 提现页面
 * 支持加密货币和银行卡提现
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
import { CURRENCIES } from "../api/skill-marketplace";
import { Wallet, CreditCard, Coins, ArrowDown, AlertCircle, CheckCircle } from "lucide-react";

// 模拟当前用户数据
const CURRENT_USER = {
  id: "user-001",
  wallet: {
    balance: 1.5,
    pendingBalance: 0.1,
    totalEarned: 5.0,
    totalWithdrawn: 3.5,
  },
};

export function WithdrawPage() {
  const [step, setStep] = useState<"input" | "confirm" | "success">("input");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("ETH");
  const [method, setMethod] = useState<"crypto" | "bank">("crypto");
  const [toAddress, setToAddress] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [bankName, setBankName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [withdrawId, setWithdrawId] = useState("");

  const availableBalance = CURRENT_USER.wallet.balance;

  const calculateFee = () => {
    const feeRate = method === "crypto" ? 0.001 : 0.01;
    const fee = (parseFloat(amount) || 0) * feeRate;
    return Math.max(fee, method === "crypto" ? 0.001 : 1);
  };

  const getNetAmount = () => {
    return (parseFloat(amount) || 0) - calculateFee();
  };

  const handleMaxAmount = () => {
    setAmount(availableBalance.toString());
  };

  const validateInput = () => {
    setError("");
    const amt = parseFloat(amount);

    if (!amt || amt <= 0) {
      setError("请输入有效金额");
      return false;
    }

    if (amt > availableBalance) {
      setError("余额不足");
      return false;
    }

    if (amt < (method === "crypto" ? 0.01 : 10)) {
      setError(`最低提现金额为 ${method === "crypto" ? "0.01 ETH" : "10 CNY"}`);
      return false;
    }

    if (method === "crypto") {
      if (!toAddress) {
        setError("请输入钱包地址");
        return false;
      }
      if (currency === "ETH" && !toAddress.startsWith("0x")) {
        setError("ETH 地址格式不正确");
        return false;
      }
    } else {
      if (!bankAccount || !bankName) {
        setError("请填写完整的银行卡信息");
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateInput()) return;

    setLoading(true);
    try {
      // 模拟提现申请
      await new Promise((resolve) => setTimeout(resolve, 1500));
      setWithdrawId("withdraw-" + Date.now());
      setStep("success");
    } catch (err) {
      setError("提现申请失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  if (step === "success") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800">
        <div className="container mx-auto px-4 py-6 max-w-2xl">
          <Card>
            <CardContent className="pt-8 pb-8 text-center">
              <CheckCircle className="h-20 w-20 text-green-500 mx-auto mb-4" />
              <div className="text-2xl font-bold">提现申请已提交</div>
              <div className="text-slate-500 mt-2">
                预计 1-3 个工作日到账
              </div>
              <div className="text-sm text-slate-400 mt-4">
                提现单号: {withdrawId}
              </div>
              <Button onClick={() => setStep("input")} className="mt-6">
                继续提现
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
          <h1 className="text-3xl font-bold mb-6">提现</h1>

          {/* 余额卡片 */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold">{availableBalance.toFixed(4)} ETH</div>
                  <div className="text-sm text-slate-500">可用余额</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">{CURRENT_USER.wallet.pendingBalance.toFixed(4)} ETH</div>
                  <div className="text-sm text-slate-500">待结算</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">{CURRENT_USER.wallet.totalWithdrawn.toFixed(4)} ETH</div>
                  <div className="text-sm text-slate-500">累计提现</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>申请提现</CardTitle>
              <CardDescription>
                提现将收取一定手续费，加密货币提现 0.1%，银行卡提现 1%
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 提现金额 */}
              <div className="space-y-2">
                <Label>提现金额</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="请输入金额"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="flex-1"
                  />
                  <Button variant="outline" onClick={handleMaxAmount}>
                    全部
                  </Button>
                </div>
                <div className="text-sm text-slate-500">
                  可提现: {availableBalance.toFixed(4)} {currency}
                </div>
              </div>

              {/* 货币选择 */}
              <div className="space-y-2">
                <Label>货币</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger>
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

              {/* 提现方式 */}
              <div className="space-y-2">
                <Label>提现方式</Label>
                <Tabs value={method} onValueChange={(v) => setMethod(v as "crypto" | "bank")}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="crypto" className="flex gap-1">
                      <Coins className="h-4 w-4" /> 加密货币
                    </TabsTrigger>
                    <TabsTrigger value="bank" className="flex gap-1">
                      <CreditCard className="h-4 w-4" /> 银行卡
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="crypto" className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>钱包地址</Label>
                      <Input
                        placeholder="0x..."
                        value={toAddress}
                        onChange={(e) => setToAddress(e.target.value)}
                      />
                      <div className="text-xs text-slate-500">
                        请确认钱包地址正确，转错地址将无法找回
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="bank" className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>银行名称</Label>
                      <Input
                        placeholder="例如：中国工商银行"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>银行卡号</Label>
                      <Input
                        placeholder="请输入银行卡号"
                        value={bankAccount}
                        onChange={(e) => setBankAccount(e.target.value)}
                      />
                    </div>
                  </TabsContent>
                </Tabs>
              </div>

              {/* 手续费说明 */}
              {amount && (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">提现金额</span>
                    <span>{amount} {currency}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-2">
                    <span className="text-slate-500">手续费</span>
                    <span>- {calculateFee().toFixed(6)} {currency}</span>
                  </div>
                  <div className="flex justify-between font-medium mt-2 pt-2 border-t">
                    <span>实际到账</span>
                    <span>{getNetAmount().toFixed(6)} {currency}</span>
                  </div>
                </div>
              )}

              {/* 错误提示 */}
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 rounded-lg">
                  <AlertCircle className="h-4 w-4" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <Button
                onClick={handleSubmit}
                disabled={!amount || loading}
                className="w-full"
                size="lg"
              >
                {loading ? "提交中..." : "提交申请"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}