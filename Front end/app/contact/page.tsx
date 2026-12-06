'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Send, 
  MessageSquare, 
  Clock, 
  CheckCircle2,
  Building2,
  BriefcaseBusiness
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useState } from 'react';
import Link from 'next/link';

const formSchema = z.object({
  name: z.string().min(2, '姓名至少 2 个字符'),
  organization: z.string().min(2, '单位名称至少 2 个字符'),
  phone: z.string().min(7, '请输入正确的联系电话'),
  email: z.string().email('请输入正确的邮箱地址'),
  demandType: z.string().min(1, '请选择咨询类型'),
  message: z.string().min(10, '需求描述至少 10 个字符'),
});

// FAQ - 中文，围绕职业教育数字化产品
const faqItems = [
  {
    question: '你们的产品支持定制化开发吗？',
    answer: '支持。我们提供定制设计与定制开发服务，如果产品现有功能不能完全满足您的业务需求，可与产品经理沟通定制方案，我们会量身打造符合您需求的功能模块。'
  },
  {
    question: '产品部署周期一般是多久？',
    answer: '标准产品通常在 5-10 个工作日内完成部署、调试与培训；如需定制开发，周期视需求复杂度而定，一般为 1-3 个月，我们会在合同中明确交付里程碑。'
  },
  {
    question: '运维期内升级服务是免费的吗？',
    answer: '合同约定的运维期内，我们提供免费的系统小版本升级服务。大版本功能升级会根据实际开发成本与客户友好协商，保障长期使用价值。'
  },
  {
    question: '如何获取产品报价？',
    answer: '请在本页填写联系表单，或直接通过电话/邮件联系我们，我们的商务同事会根据您所在院校的规模、选用的产品模块，为您提供详细的报价方案。'
  }
];

export default function ContactPage() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      organization: '',
      phone: '',
      email: '',
      demandType: '',
      message: '',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    console.log(values);
    // 模拟提交
    setTimeout(() => {
      setIsSubmitted(true);
    }, 800);
  }

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative h-[33vh] min-h-[260px] flex items-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center -z-20"
          style={{ backgroundImage: "url('/images/jiaoshi.jpg')" }}
        />
        <div className="absolute inset-0 bg-black/[0.35] -z-10" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 to-transparent -z-10" />

        <div className="w-full container mx-auto px-4">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/90 backdrop-blur-sm">Contact Us</p>
            <h1 className="text-4xl font-bold tracking-tight text-white drop-shadow-lg sm:text-5xl md:text-6xl">
              联系我们
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-white/[0.85] drop-shadow">
              北京世纪源创数字科技有限公司，专注职业教育过程管理数字化。
              无论是产品咨询、商务合作还是技术支持，我们都期待与您沟通。
            </p>
          </div>
        </div>
      </section>

      {/* 联系表单 & 信息 */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid gap-12 lg:grid-cols-2">
            {/* 左侧：联系信息卡片 */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <div>
                <h2 className="text-3xl font-bold tracking-tight">多种方式联系我们</h2>
                <p className="mt-2 text-lg text-muted-foreground">
                  您可以通过下方任一方式与我们取得联系，工作日 24 小时内回复。
                </p>
              </div>

              <div className="space-y-5">
                <Card className="rounded-2xl p-6 border border-border/70 bg-background/50 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10">
                  <div className="flex items-start">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mr-4">
                      <Building2 className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">公司名称</h3>
                      <p className="mt-1 text-muted-foreground">北京世纪源创数字科技有限公司</p>
                    </div>
                  </div>
                </Card>

                <Card className="rounded-2xl p-6 border border-border/70 bg-background/50 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10">
                  <div className="flex items-start">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mr-4">
                      <MapPin className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">公司地址</h3>
                      <p className="mt-1 text-muted-foreground">北京市朝阳区</p>
                      <Link 
                        href="https://www.sjcode.cn/" 
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary text-sm mt-2 inline-block hover:underline"
                      >
                        访问原网站 →
                      </Link>
                    </div>
                  </div>
                </Card>

                <Card className="rounded-2xl p-6 border border-border/70 bg-background/50 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10">
                  <div className="flex items-start">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mr-4">
                      <Mail className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">商务与咨询邮箱</h3>
                      <p className="mt-1 text-muted-foreground">请提交右侧表单留言，我们会尽快回复您的邮箱</p>
                      <Button variant="link" size="sm" asChild className="px-0 h-auto py-0 mt-2">
                        <a href="mailto:contact@sjcode.cn">
                          发送邮件 →
                        </a>
                      </Button>
                    </div>
                  </div>
                </Card>

                <Card className="rounded-2xl p-6 border border-border/70 bg-background/50 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10">
                  <div className="flex items-start">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mr-4">
                      <Phone className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">电话合作</h3>
                      <p className="mt-1 text-muted-foreground">请通过右侧表单留下您的联系电话，我们将第一时间与您联系。</p>
                    </div>
                  </div>
                </Card>

                <Card className="rounded-2xl p-6 border border-border/70 bg-background/50 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10">
                  <div className="flex items-start">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mr-4">
                      <Clock className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">工作时间</h3>
                      <p className="mt-1 text-muted-foreground">
                        周一 - 周五：09:00 - 18:00
                      </p>
                      <p className="text-muted-foreground">
                        周六 - 周日：休息（紧急运维除外）
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="rounded-2xl p-6 border border-border/70 bg-background/50 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10">
                  <div className="flex items-start">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mr-4">
                      <BriefcaseBusiness className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">服务范围</h3>
                      <p className="mt-1 text-muted-foreground">
                        全国范围内的高等院校、职业院校、教育机构
                      </p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        {['教务管理', '实习管理', '德育评价', '院长助手', '报修管理', '课程档案', '定制开发'].map(t => (
                          <span 
                            key={t}
                            className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </motion.div>

            {/* 右侧：联系表单 */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
            >
              <Card className="relative overflow-hidden rounded-2xl border-border/70 bg-background p-6 shadow-lg shadow-primary/5 md:p-8">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-sky-500 to-cyan-400" />
                {!isSubmitted ? (
                  <>
                    <div className="mb-6">
                      <h3 className="text-2xl font-bold tracking-tight">提交您的咨询</h3>
                      <p className="text-muted-foreground mt-2">
                        请填写以下信息，我们的同事会在工作日 24 小时内与您取得联系。
                      </p>
                    </div>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>联系人姓名 *</FormLabel>
                                <FormControl>
                                  <Input placeholder="请输入您的姓名" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="organization"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>单位/院校名称 *</FormLabel>
                                <FormControl>
                                  <Input placeholder="请输入单位或院校名称" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                          <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>联系电话 *</FormLabel>
                                <FormControl>
                                  <Input placeholder="请输入您的联系电话" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>邮箱地址 *</FormLabel>
                                <FormControl>
                                  <Input placeholder="your@email.com" type="email" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="demandType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>咨询类型 *</FormLabel>
                              <FormControl>
                                <select
                                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                  {...field}
                                >
                                  <option value="">请选择咨询类型</option>
                                  <option value="product">产品咨询</option>
                                  <option value="custom">定制开发</option>
                                  <option value="cooperation">商务合作</option>
                                  <option value="training">培训申请</option>
                                  <option value="support">技术支持 / 运维</option>
                                  <option value="other">其他</option>
                                </select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="message"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>需求描述 *</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="请简要描述您的需求，例如：我们院校希望了解教务管理系统的功能与报价..."
                                  className="min-h-[140px] resize-none"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <Button type="submit" className="w-full h-11">
                          <Send className="mr-2 h-4 w-4" /> 提交咨询
                        </Button>

                        <p className="text-xs text-muted-foreground text-center pt-1">
                          我们承诺您的信息仅用于本次咨询回复，不会用于其他商业用途。
                        </p>
                      </form>
                    </Form>
                  </>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35 }}
                    className="flex flex-col items-center justify-center py-14 text-center"
                  >
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                      <CheckCircle2 className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="text-2xl font-bold tracking-tight mb-2">提交成功！</h3>
                    <p className="text-muted-foreground max-w-md leading-relaxed">
                      感谢您的咨询，我们的同事已收到您的信息，
                      将在工作日 24 小时内与您取得联系。
                    </p>
                    <div className="flex flex-wrap justify-center gap-3 mt-8">
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setIsSubmitted(false);
                          form.reset();
                        }}
                      >
                        再次提交
                      </Button>
                      <Button asChild>
                        <Link href="/products">
                          浏览产品 →
                        </Link>
                      </Button>
                    </div>
                  </motion.div>
                )}
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-sm font-medium text-primary mb-2">FAQ</p>
            <h2 className="text-3xl font-bold tracking-tight mb-4">常见问题</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              以下是客户咨询频率较高的问题，希望能帮助您快速找到答案。
            </p>
          </div>
          
          <div className="grid gap-6 md:grid-cols-2 max-w-5xl mx-auto">
            {faqItems.map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                viewport={{ once: true }}
              >
                <Card className="p-6 h-full border bg-background/50 backdrop-blur-sm hover:shadow-md transition-all">
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <MessageSquare className="h-4 w-4 text-primary" />
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-2">{item.question}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{item.answer}</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Map / 视觉占位区 */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight mb-4">关注我们</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              北京世纪源创数字科技有限公司 · 京ICP备2022016630
            </p>
          </div>
          
          <div className="relative h-[320px] overflow-hidden rounded-2xl border border-primary/[0.15] bg-gradient-to-br from-primary/10 via-background to-cyan-500/5 shadow-sm">
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
            <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
              <Building2 className="h-16 w-16 text-primary/60 mb-5" />
              <h3 className="text-xl font-bold mb-2">北京世纪源创数字科技有限公司</h3>
              <p className="text-muted-foreground max-w-lg">
                数字化 — 助力职业教育过程管理
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-6">
                {['师德师风', '实习易', '德育系统', '院长助手', '报修系统', '教务系统'].map(t => (
                  <span 
                    key={t}
                    className="text-xs px-3 py-1.5 rounded-full bg-background border text-foreground/80 font-medium"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
